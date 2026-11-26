import { StudyGroup } from '../models/StudyGroup.js';
import { GroupMembership } from '../models/GroupMembership.js';
import { GroupMessage } from '../models/GroupMessage.js';
import { User } from '../models/User.js';
import { FileMetadata } from '../models/FileMetadata.js';
import { Notification } from '../models/Notification.js';
import { searchEngine } from '../engines/daa/searchEngine.js';
import { dbmsEngine } from '../engines/dbms/dbmsEngine.js';
import { webEngine } from '../engines/web/webEngine.js';
import { taskScheduler } from '../engines/os/taskScheduler.js';

// Get study groups accessible to current user
export const getStudyGroups = async (req, res, next) => {
  try {
    const user = req.user;
    let groups = [];

    if (user.role === 'STUDENT') {
      // Find all memberships for this student
      const memberships = await GroupMembership.find({
        studentId: user._id,
        isActive: true,
      }).lean();

      const groupIds = memberships.map(m => m.groupId);

      // Fetch groups populated with faculty information
      const rawGroups = await StudyGroup.find({
        _id: { $in: groupIds },
        isActive: true,
      })
        .populate('facultyId', 'name email designation avatar department')
        .sort({ lastActivityAt: -1 })
        .lean();

      // Compute unread message count for each group
      groups = await Promise.all(
        rawGroups.map(async group => {
          const membership = memberships.find(m => m.groupId.toString() === group._id.toString());
          const lastRead = membership ? new Date(membership.lastReadAt) : new Date(0);

          const unreadCount = await GroupMessage.countDocuments({
            groupId: group._id,
            createdAt: { $gt: lastRead },
          });

          const memberCount = await GroupMembership.countDocuments({
            groupId: group._id,
            isActive: true,
          });

          return {
            ...group,
            unreadCount,
            memberCount,
            joinedAt: membership?.joinedAt,
          };
        })
      );
    } else if (user.role === 'FACULTY' || user.role === 'ADMIN') {
      // Faculty and Admins can view academic groups, with groups they created marked and prioritized
      const rawGroups = await StudyGroup.find({ isActive: true })
        .populate('facultyId', 'name email designation avatar department')
        .sort({ lastActivityAt: -1 })
        .lean();

      groups = await Promise.all(
        rawGroups.map(async group => {
          const memberCount = await GroupMembership.countDocuments({
            groupId: group._id,
            isActive: true,
          });

          const isOwner =
            user.role === 'ADMIN' ||
            (group.facultyId?._id
              ? group.facultyId._id.toString() === user._id.toString()
              : group.facultyId?.toString() === user._id.toString());

          return {
            ...group,
            isOwner,
            unreadCount: 0,
            memberCount,
          };
        })
      );
    }

    return res.status(200).json({
      success: true,
      count: groups.length,
      groups,
    });
  } catch (err) {
    next(err);
  }
};

// Get single group details
export const getStudyGroupById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const group = await StudyGroup.findById(id)
      .populate('facultyId', 'name email designation avatar department')
      .lean();

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Study group not found.',
      });
    }

    // Check authorization: if student, must be an active member
    let membership = null;
    if (user.role === 'STUDENT') {
      membership = await GroupMembership.findOne({
        groupId: id,
        studentId: user._id,
        isActive: true,
      });

      if (!membership) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You are not a member of this academic group.',
        });
      }
    }

    const memberCount = await GroupMembership.countDocuments({
      groupId: id,
      isActive: true,
    });

    const isOwner =
      user.role === 'ADMIN' ||
      (group.facultyId?._id
        ? group.facultyId._id.toString() === user._id.toString()
        : group.facultyId?.toString() === user._id.toString());

    return res.status(200).json({
      success: true,
      group: {
        ...group,
        memberCount,
        isOwner,
        isMember: Boolean(membership || isOwner),
      },
    });
  } catch (err) {
    next(err);
  }
};

// Create a new study group (Faculty or Admin only)
export const createStudyGroup = async (req, res, next) => {
  try {
    const {
      groupName,
      subjectName,
      department,
      semester,
      section,
      academicYear,
      description = '',
      groupImage = '',
    } = req.body;

    if (!groupName || !subjectName || !department || !semester || !section || !academicYear) {
      return res.status(400).json({
        success: false,
        message: 'Group name, subject name, department, semester, section, and academic year are required.',
      });
    }

    const group = await StudyGroup.create({
      groupName,
      subjectName,
      department,
      semester: parseInt(semester, 10),
      section,
      academicYear,
      description,
      groupImage,
      facultyId: req.user._id,
      lastActivityAt: new Date(),
      lastMessageSnippet: 'Academic group created',
      lastMessageType: 'ANNOUNCEMENT',
    });

    // Create initial welcome announcement message in group
    await GroupMessage.create({
      groupId: group._id,
      senderId: req.user._id,
      senderRole: req.user.role,
      messageType: 'ANNOUNCEMENT',
      text: `Welcome to ${group.groupName} (${group.subjectName})! Course notes, assignments, and study materials will be shared here.`,
    });

    // Optional: Auto-import students from existing group code if specified during creation
    let importedCount = 0;
    if (req.body.importGroupCode && req.body.importGroupCode.trim()) {
      const cleanCode = req.body.importGroupCode.trim().toUpperCase();
      const sourceGroup = await StudyGroup.findOne({
        $or: [{ groupCode: cleanCode }, ...(cleanCode.length === 24 ? [{ _id: cleanCode }] : [])],
        isActive: true,
      });

      if (sourceGroup) {
        const sourceMemberships = await GroupMembership.find({
          groupId: sourceGroup._id,
          isActive: true,
        }).populate('studentId');

        for (const sm of sourceMemberships) {
          if (sm.studentId && sm.studentId.role === 'STUDENT') {
            await GroupMembership.create({
              groupId: group._id,
              studentId: sm.studentId._id,
              joinedAt: new Date(),
              lastReadAt: new Date(),
            });
            importedCount++;
          }
        }
      }
    }

    // Index group in DAA Search Engine
    searchEngine.indexStudyGroup(group);

    await dbmsEngine.logAudit(req.user._id, req.user.role, 'CREATE_STUDY_GROUP', 'StudyGroup', group._id, { groupName, importedCount }, req.ip);

    return res.status(201).json({
      success: true,
      message:
        importedCount > 0
          ? `Study group created and ${importedCount} student(s) enrolled from group code.`
          : 'Study group created successfully.',
      group,
      importedCount,
    });
  } catch (err) {
    next(err);
  }
};

// Update study group (Faculty owner or Admin)
export const updateStudyGroup = async (req, res, next) => {
  try {
    const { id } = req.params;
    const group = await StudyGroup.findById(id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    // Verify ownership
    if (req.user.role !== 'ADMIN' && group.facultyId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized: You are not the owner of this group.' });
    }

    const updates = req.body;
    const updated = await StudyGroup.findByIdAndUpdate(id, updates, { new: true, runValidators: true });

    // Update in DAA
    searchEngine.indexStudyGroup(updated);

    return res.status(200).json({
      success: true,
      message: 'Study group updated successfully.',
      group: updated,
    });
  } catch (err) {
    next(err);
  }
};

// Delete study group (Faculty owner or Admin)
export const deleteStudyGroup = async (req, res, next) => {
  try {
    const { id } = req.params;
    const group = await StudyGroup.findById(id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    if (req.user.role !== 'ADMIN' && group.facultyId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized: You cannot delete this group.' });
    }

    // Cascade remove memberships and messages
    await GroupMembership.deleteMany({ groupId: id });
    await GroupMessage.deleteMany({ groupId: id });
    await StudyGroup.findByIdAndDelete(id);

    // Remove from DAA search engine
    searchEngine.removeStudyGroup(id);

    await dbmsEngine.logAudit(req.user._id, req.user.role, 'DELETE_STUDY_GROUP', 'StudyGroup', id, { groupName: group.groupName }, req.ip);

    return res.status(200).json({
      success: true,
      message: 'Study group and associated memberships deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

// Search registered students by SRN or Name (Faculty or Admin only)
export const searchStudents = async (req, res, next) => {
  try {
    const { srn, name, department, semester, limit = 20 } = req.query;

    const query = { role: 'STUDENT', isActive: true };

    if (srn && srn.trim()) {
      query.srn = { $regex: srn.trim().toUpperCase(), $options: 'i' };
    }

    if (name && name.trim()) {
      query.name = { $regex: name.trim(), $options: 'i' };
    }

    if (department && department !== 'All') {
      query.department = department;
    }

    if (semester) {
      query.semester = parseInt(semester, 10);
    }

    const students = await User.find(query)
      .select('name srn email department semester section academicYear avatar')
      .limit(parseInt(limit, 10))
      .sort({ srn: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (err) {
    next(err);
  }
};

// Get members of a study group
export const getGroupMembers = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const group = await StudyGroup.findById(id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    // If student, verify membership
    if (user.role === 'STUDENT') {
      const isMember = await GroupMembership.exists({ groupId: id, studentId: user._id, isActive: true });
      if (!isMember) {
        return res.status(403).json({ success: false, message: 'Access denied: not a group member.' });
      }
    }

    const memberships = await GroupMembership.find({ groupId: id, isActive: true })
      .populate('studentId', 'name srn email department semester section avatar')
      .sort({ joinedAt: -1 })
      .lean();

    const members = memberships
      .filter(m => m.studentId) // guard against any null references
      .map(m => ({
        membershipId: m._id,
        joinedAt: m.joinedAt,
        ...m.studentId,
      }));

    return res.status(200).json({
      success: true,
      count: members.length,
      members,
    });
  } catch (err) {
    next(err);
  }
};

// Add student(s) to study group by SRN or studentId (Faculty owner or Admin only)
export const addGroupMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { srn, studentId, studentIds, srnList, groupCode, sourceGroupCode } = req.body;

    // If a group code is provided, delegate to importMembersByCode
    if (groupCode || sourceGroupCode) {
      return importMembersByCode(req, res, next);
    }

    const group = await StudyGroup.findById(id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    // Verify faculty or admin role
    if (req.user.role !== 'ADMIN' && req.user.role !== 'FACULTY') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Only faculty members and administrators can add students to groups.',
      });
    }

    const targetStudents = [];

    // 1. Single SRN addition
    if (srn) {
      const student = await User.findOne({ srn: srn.trim().toUpperCase(), role: 'STUDENT' });
      if (!student) {
        return res.status(404).json({
          success: false,
          message: `No registered student found with SRN: ${srn}`,
        });
      }
      targetStudents.push(student);
    }

    // 2. Single studentId addition
    if (studentId) {
      const student = await User.findById(studentId);
      if (student && student.role === 'STUDENT') {
        targetStudents.push(student);
      }
    }

    // 3. Bulk SRN array
    if (Array.isArray(srnList) && srnList.length > 0) {
      const upperSrns = srnList.map(s => s.trim().toUpperCase());
      const bulkStudents = await User.find({ srn: { $in: upperSrns }, role: 'STUDENT' });
      targetStudents.push(...bulkStudents);
    }

    // 4. Bulk studentId array
    if (Array.isArray(studentIds) && studentIds.length > 0) {
      const bulkStudents = await User.find({ _id: { $in: studentIds }, role: 'STUDENT' });
      targetStudents.push(...bulkStudents);
    }

    if (targetStudents.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid SRN or select student(s) to add.',
      });
    }

    const added = [];
    const alreadyMembers = [];

    for (const student of targetStudents) {
      try {
        // Prevent duplicate membership
        const existing = await GroupMembership.findOne({ groupId: id, studentId: student._id });
        if (existing) {
          if (!existing.isActive) {
            existing.isActive = true;
            existing.joinedAt = new Date();
            await existing.save();
            added.push(student);
          } else {
            alreadyMembers.push(student.srn || student.name);
          }
        } else {
          await GroupMembership.create({
            groupId: id,
            studentId: student._id,
            joinedAt: new Date(),
            lastReadAt: new Date(),
          });
          added.push(student);

          // Dispatch notification to the newly added student
          await Notification.create({
            userId: student._id,
            groupId: group._id,
            type: 'GROUP_INVITE',
            title: `Added to ${group.groupName}`,
            message: `You were added to ${group.groupName} (${group.subjectName}) by faculty.`,
            link: `/study-material?group=${group._id}`,
          });

          // Real-time socket event to the student if online
          webEngine.emitToUser(student._id, 'GROUP_ADDED', {
            groupId: group._id,
            groupName: group.groupName,
            subjectName: group.subjectName,
          });
        }
      } catch (err) {
        if (err.code === 11000) {
          alreadyMembers.push(student.srn || student.name);
        } else {
          throw err;
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: `Successfully added ${added.length} student(s) to ${group.groupName}.`,
      addedCount: added.length,
      alreadyMembers,
    });
  } catch (err) {
    next(err);
  }
};

// Remove student from study group (Faculty owner or Admin only)
export const removeGroupMember = async (req, res, next) => {
  try {
    const { id, studentId } = req.params;

    const group = await StudyGroup.findById(id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    if (req.user.role !== 'ADMIN' && req.user.role !== 'FACULTY') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Only faculty members and administrators can remove students.',
      });
    }

    const removed = await GroupMembership.findOneAndDelete({ groupId: id, studentId });
    if (!removed) {
      return res.status(404).json({
        success: false,
        message: 'Membership not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Student removed from study group.',
    });
  } catch (err) {
    next(err);
  }
};

// Mark group messages as read for student
export const markGroupAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const studentId = req.user._id;

    await GroupMembership.findOneAndUpdate(
      { groupId: id, studentId },
      { $set: { lastReadAt: new Date() } }
    );

    return res.status(200).json({
      success: true,
      message: 'Marked group as read.',
    });
  } catch (err) {
    next(err);
  }
};

// Preview a study group and student count by groupCode
export const getGroupByCode = async (req, res, next) => {
  try {
    const { code } = req.params;
    if (!code || !code.trim()) {
      return res.status(400).json({ success: false, message: 'Group code is required.' });
    }

    const cleanCode = code.trim().toUpperCase();
    const group = await StudyGroup.findOne({
      $or: [
        { groupCode: cleanCode },
        ...(cleanCode.length === 24 ? [{ _id: cleanCode }] : []),
      ],
      isActive: true,
    })
      .populate('facultyId', 'name email designation department')
      .lean();

    if (!group) {
      return res.status(404).json({
        success: false,
        message: `No active study group found matching code: "${cleanCode}".`,
      });
    }

    const memberCount = await GroupMembership.countDocuments({
      groupId: group._id,
      isActive: true,
    });

    return res.status(200).json({
      success: true,
      group: {
        id: group._id,
        _id: group._id,
        groupName: group.groupName,
        subjectName: group.subjectName,
        department: group.department,
        semester: group.semester,
        section: group.section,
        academicYear: group.academicYear,
        groupCode: group.groupCode,
        facultyName: group.facultyId?.name || 'Faculty Member',
        facultyDepartment: group.facultyId?.department,
        memberCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Import all students from a source group code into a target group
export const importMembersByCode = async (req, res, next) => {
  try {
    const { id } = req.params;
    const groupCode = req.body.groupCode || req.body.sourceGroupCode;

    if (!groupCode || !groupCode.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Source group code is required to import members.',
      });
    }

    const targetGroup = await StudyGroup.findById(id);
    if (!targetGroup) {
      return res.status(404).json({ success: false, message: 'Target study group not found.' });
    }

    // Role check: Faculty or Admin
    if (req.user.role !== 'ADMIN' && req.user.role !== 'FACULTY') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Only faculty members and administrators can import students.',
      });
    }

    const cleanCode = groupCode.trim().toUpperCase();
    const sourceGroup = await StudyGroup.findOne({
      $or: [
        { groupCode: cleanCode },
        ...(cleanCode.length === 24 ? [{ _id: cleanCode }] : []),
      ],
      isActive: true,
    });

    if (!sourceGroup) {
      return res.status(404).json({
        success: false,
        message: `No active study group found matching code: "${cleanCode}". Please verify the code.`,
      });
    }

    if (sourceGroup._id.toString() === targetGroup._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot import students from the same group.',
      });
    }

    // Fetch all active student memberships from source group
    const sourceMemberships = await GroupMembership.find({
      groupId: sourceGroup._id,
      isActive: true,
    }).populate('studentId', 'name srn email role');

    const sourceStudents = sourceMemberships
      .map((m) => m.studentId)
      .filter((s) => s && s.role === 'STUDENT');

    if (sourceStudents.length === 0) {
      return res.status(400).json({
        success: false,
        message: `Source group "${sourceGroup.groupName}" does not have any enrolled students to import.`,
      });
    }

    const added = [];
    const alreadyMembers = [];

    for (const student of sourceStudents) {
      const existing = await GroupMembership.findOne({
        groupId: targetGroup._id,
        studentId: student._id,
      });

      if (existing) {
        if (!existing.isActive) {
          existing.isActive = true;
          existing.joinedAt = new Date();
          await existing.save();
          added.push(student);
        } else {
          alreadyMembers.push(student.srn || student.name);
        }
      } else {
        await GroupMembership.create({
          groupId: targetGroup._id,
          studentId: student._id,
          joinedAt: new Date(),
          lastReadAt: new Date(),
        });
        added.push(student);

        // Send in-app notification to the newly added student
        try {
          await Notification.create({
            recipientId: student._id,
            title: `Added to ${targetGroup.groupName}`,
            message: `You were enrolled in ${targetGroup.groupName} (${targetGroup.subjectName}) by faculty.`,
            type: 'GROUP_ADDED',
            referenceId: targetGroup._id,
            referenceType: 'STUDY_GROUP',
          });
        } catch {
          // ignore notification failure
        }
      }
    }

    targetGroup.lastActivityAt = new Date();
    await targetGroup.save();

    const totalMembers = await GroupMembership.countDocuments({
      groupId: targetGroup._id,
      isActive: true,
    });

    await dbmsEngine.logAudit(
      req.user._id,
      req.user.role,
      'IMPORT_GROUP_MEMBERS',
      'StudyGroup',
      targetGroup._id,
      {
        sourceGroupId: sourceGroup._id,
        sourceGroupCode: sourceGroup.groupCode,
        importedCount: added.length,
        alreadyMemberCount: alreadyMembers.length,
      },
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: `Successfully imported ${added.length} student(s) from "${sourceGroup.groupName}" (${sourceGroup.groupCode}).${
        alreadyMembers.length > 0 ? ` (${alreadyMembers.length} were already enrolled)` : ''
      }`,
      sourceGroup: {
        id: sourceGroup._id,
        groupName: sourceGroup.groupName,
        subjectName: sourceGroup.subjectName,
        groupCode: sourceGroup.groupCode,
      },
      importedCount: added.length,
      alreadyMemberCount: alreadyMembers.length,
      totalMembers,
      addedStudents: added.map((s) => ({ id: s._id, name: s.name, srn: s.srn })),
    });
  } catch (err) {
    next(err);
  }
};

