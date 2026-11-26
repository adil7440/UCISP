import { GroupMessage } from '../models/GroupMessage.js';
import { StudyGroup } from '../models/StudyGroup.js';
import { GroupMembership } from '../models/GroupMembership.js';
import { webEngine } from '../engines/web/webEngine.js';
import { taskScheduler } from '../engines/os/taskScheduler.js';

// Get message history for a group
export const getGroupMessages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;
    const { limit = 50, before } = req.query;

    const group = await StudyGroup.findById(id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    // Verify access
    if (user.role === 'STUDENT') {
      const isMember = await GroupMembership.exists({ groupId: id, studentId: user._id, isActive: true });
      if (!isMember) {
        return res.status(403).json({ success: false, message: 'Forbidden: You are not a member of this group.' });
      }
    }

    const query = { groupId: id };
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));

    const messages = await GroupMessage.find(query)
      .populate('senderId', 'name email designation avatar role')
      .populate('attachment.fileId')
      .sort({ createdAt: 1 })
      .limit(limitNum)
      .lean();

    // If student opened messages, automatically mark group read
    if (user.role === 'STUDENT') {
      await GroupMembership.findOneAndUpdate(
        { groupId: id, studentId: user._id },
        { $set: { lastReadAt: new Date() } }
      );
    }

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (err) {
    next(err);
  }
};

// Send a text message or announcement (FACULTY or ADMIN ONLY - enforced at backend!)
export const createGroupMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;
    const { text, messageType = 'TEXT' } = req.body;

    // Strict Backend Security Check: Students are NEVER allowed to post messages
    if (user.role === 'STUDENT') {
      return res.status(403).json({
        success: false,
        message: 'Security Violation: Students have read-only access to academic groups.',
      });
    }

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message content cannot be empty.',
      });
    }

    const group = await StudyGroup.findById(id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    // Verify faculty or admin role
    if (user.role !== 'ADMIN' && user.role !== 'FACULTY') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Only faculty members and administrators can share messages in academic groups.',
      });
    }

    const message = await GroupMessage.create({
      groupId: id,
      senderId: user._id,
      senderRole: user.role,
      messageType,
      text: text.trim(),
    });

    const populated = await GroupMessage.findById(message._id)
      .populate('senderId', 'name email designation avatar role')
      .lean();

    // Update group activity
    group.lastActivityAt = new Date();
    group.lastMessageSnippet = text.trim().substring(0, 75);
    group.lastMessageType = messageType;
    await group.save();

    // 1. Real-time emit to active group members in room
    webEngine.emitToGroup(id, 'NEW_MESSAGE', populated);

    // 2. Schedule background OS task to notify all registered students in group
    await taskScheduler.enqueue('DISPATCH_GROUP_NOTIFICATIONS', {
      groupId: group._id,
      groupName: group.groupName,
      messageId: message._id,
      senderName: user.name,
      snippet: text.trim().substring(0, 80),
      type: 'STUDY_MATERIAL',
    }, 2);

    return res.status(201).json({
      success: true,
      message: 'Message sent successfully.',
      data: populated,
    });
  } catch (err) {
    next(err);
  }
};

// Delete message (Faculty owner or Admin)
export const deleteGroupMessage = async (req, res, next) => {
  try {
    const { id, messageId } = req.params;
    const user = req.user;

    if (user.role === 'STUDENT') {
      return res.status(403).json({
        success: false,
        message: 'Security Violation: Students cannot delete messages.',
      });
    }

    const group = await StudyGroup.findById(id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    if (user.role !== 'ADMIN' && group.facultyId.toString() !== user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You do not own this group.',
      });
    }

    await GroupMessage.findByIdAndDelete(messageId);

    // Real-time emit to group
    webEngine.emitToGroup(id, 'MESSAGE_DELETED', { messageId });

    return res.status(200).json({
      success: true,
      message: 'Message deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

