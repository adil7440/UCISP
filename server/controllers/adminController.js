import fs from 'fs';
import { createWorker } from 'tesseract.js';
import { User } from '../models/User.js';
import { StudyGroup } from '../models/StudyGroup.js';
import { AuditLog } from '../models/AuditLog.js';
import { taskScheduler } from '../engines/os/taskScheduler.js';
import { dbmsEngine } from '../engines/dbms/dbmsEngine.js';
import { searchEngine } from '../engines/daa/searchEngine.js';

// Get system-wide metrics and engine status
export const getSystemMetrics = async (req, res, next) => {
  try {
    const osMetrics = await taskScheduler.getMetrics();
    const dbmsHealth = await dbmsEngine.getDatabaseHealth();
    const dbmsIntegrity = await dbmsEngine.verifyReferentialIntegrity();
    const daaStats = searchEngine.getStats();

    const counts = {
      students: await User.countDocuments({ role: 'STUDENT' }),
      faculty: await User.countDocuments({ role: 'FACULTY' }),
      admins: await User.countDocuments({ role: 'ADMIN' }),
      groups: await StudyGroup.countDocuments(),
    };

    const recentAudits = await AuditLog.find()
      .populate('userId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();

    return res.status(200).json({
      success: true,
      counts,
      engines: {
        osEngine: {
          name: 'E1 - OS Background Task Scheduler',
          status: 'ACTIVE',
          data: osMetrics,
        },
        dbmsEngine: {
          name: 'E2 - DBMS Persistence & Integrity Engine',
          status: dbmsIntegrity.status,
          health: dbmsHealth,
          integrity: dbmsIntegrity,
        },
        daaEngine: {
          name: 'E3 - DAA Intelligent Search & Trie Engine',
          status: 'INDEXED',
          stats: daaStats,
        },
        webEngine: {
          name: 'E4 - Web Technology Real-time Engine',
          status: 'ONLINE',
        },
      },
      recentAudits,
    });
  } catch (err) {
    next(err);
  }
};

// Get list of users with filter by role, department, status, and search
export const getUsers = async (req, res, next) => {
  try {
    const { role, department, search, page = 1, limit = 20 } = req.query;

    const query = {};
    if (role && role !== 'ALL') {
      query.role = role;
    }
    if (department && department !== 'ALL') {
      query.department = department;
    }
    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { srn: { $regex: q, $options: 'i' } },
        { facultyId: { $regex: q, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const totalCount = await User.countDocuments(query);
    const users = await User.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    return res.status(200).json({
      success: true,
      count: users.length,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum),
      currentPage: pageNum,
      users,
    });
  } catch (err) {
    next(err);
  }
};

// Toggle user activation status (Active / Inactive)
export const toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (user.role === 'ADMIN' && user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own administrator account.',
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    await dbmsEngine.logAudit(
      req.user._id,
      'ADMIN',
      user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      'User',
      user._id,
      { email: user.email, newStatus: user.isActive },
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: `User ${user.name} is now ${user.isActive ? 'Active' : 'Deactivated'}.`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Update user account details (Admin edit)
export const updateUserDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      email,
      role,
      srn,
      facultyId,
      dob,
      department,
      semester,
      section,
      designation,
      academicYear,
      isActive,
      newPassword,
      resetPasswordToDob,
    } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Check email uniqueness if email changed
    if (email && email.trim().toLowerCase() !== user.email) {
      const emailExists = await User.findOne({
        email: email.trim().toLowerCase(),
        _id: { $ne: user._id },
      });
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Email already in use by another account.' });
      }
      user.email = email.trim().toLowerCase();
    }

    // Check SRN uniqueness if SRN changed
    if (srn && srn.trim().toUpperCase() !== (user.srn || '')) {
      const srnExists = await User.findOne({
        srn: srn.trim().toUpperCase(),
        _id: { $ne: user._id },
      });
      if (srnExists) {
        return res.status(400).json({ success: false, message: `SRN '${srn}' already assigned to another user.` });
      }
      user.srn = srn.trim().toUpperCase();
    }

    // Check Faculty ID uniqueness if facultyId changed
    if (facultyId && facultyId.trim().toUpperCase() !== (user.facultyId || '')) {
      const facExists = await User.findOne({
        facultyId: facultyId.trim().toUpperCase(),
        _id: { $ne: user._id },
      });
      if (facExists) {
        return res.status(400).json({ success: false, message: `Faculty ID '${facultyId}' already assigned.` });
      }
      user.facultyId = facultyId.trim().toUpperCase();
    }

    if (name) user.name = name.trim();
    if (role) user.role = role;
    if (dob !== undefined) user.dob = dob ? dob.trim() : '';
    if (department !== undefined) user.department = department.trim();
    if (semester !== undefined) user.semester = Number(semester);
    if (section !== undefined) user.section = section.trim().toUpperCase();
    if (designation !== undefined) user.designation = designation.trim();
    if (academicYear !== undefined) user.academicYear = academicYear.trim();
    if (isActive !== undefined) user.isActive = Boolean(isActive);

    // Password updates
    if (newPassword && newPassword.trim()) {
      user.passwordHash = await User.hashPassword(newPassword.trim());
    } else if (resetPasswordToDob && user.dob) {
      user.passwordHash = await User.hashPassword(user.dob);
    }

    await user.save();

    // Re-index search engine if name, SRN, or email changed
    try {
      await searchEngine.initialize();
    } catch (e) {
      console.warn('Search engine re-index warning:', e.message);
    }

    await dbmsEngine.logAudit(
      req.user._id,
      'ADMIN',
      'USER_UPDATED_BY_ADMIN',
      'User',
      user._id,
      { email: user.email, updatedFields: req.body },
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: `User account '${user.name}' updated successfully.`,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        srn: user.srn,
        facultyId: user.facultyId,
        dob: user.dob,
        department: user.department,
        semester: user.semester,
        section: user.section,
        designation: user.designation,
        academicYear: user.academicYear,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Run manual DAA index rebuild
export const triggerIndexRebuild = async (req, res, next) => {
  try {
    await searchEngine.initialize();
    return res.status(200).json({
      success: true,
      message: 'DAA Inverted Index and Autocomplete Trie successfully rebuilt.',
      stats: searchEngine.getStats(),
    });
  } catch (err) {
    next(err);
  }
};

// OCR extraction from uploaded student roster sheet image
export const extractStudentsFromImage = async (req, res, next) => {
  let tempFilePath = null;
  let worker = null;
  try {
    if (!req.file && !req.body.imageBase64 && !req.body.imagePath) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image of the student roster sheet.',
      });
    }

    let imageSource = null;
    if (req.file) {
      tempFilePath = req.file.path;
      imageSource = req.file.path;
    } else if (req.body.imagePath) {
      imageSource = req.body.imagePath;
    } else if (req.body.imageBase64) {
      imageSource = Buffer.from(req.body.imageBase64.replace(/^data:image\/\w+;base64,/, ''), 'base64');
    }

    worker = await createWorker('eng');
    await worker.setParameters({
      tessedit_pageseg_mode: '3',
    });

    const ret = await worker.recognize(imageSource);
    const rawText = ret.data.text || '';
    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);

    const parsedStudents = [];
    const seenSrns = new Set();

    for (const line of lines) {
      // Find SRN pattern (e.g. 02FE24BCS077)
      const srnMatch = line.match(/\b([0-9]{2}[A-Z]{2}[0-9]{2}[A-Z]{2,4}[0-9]{2,4})\b/i);
      // Find Date of Birth pattern (e.g. 14/03/2006, 05-11-2005, 14.03.2006)
      const dobMatch = line.match(/\b([0-3]?[0-9][\/\-.][0-1]?[0-9][\/\-.](?:19|20)\d{2})\b/);

      if (srnMatch && dobMatch) {
        const srn = srnMatch[1].toUpperCase();
        if (seenSrns.has(srn)) continue;
        seenSrns.add(srn);

        const dob = dobMatch[1].replace(/[-.]/g, '/'); // normalize to DD/MM/YYYY

        // Everything between SRN and DOB is the student's name
        const afterSrn = line.substring(line.indexOf(srnMatch[0]) + srnMatch[0].length);
        const namePart = afterSrn.substring(0, afterSrn.indexOf(dobMatch[0]));
        const cleanName = namePart.replace(/[|\-_:;]/g, ' ').replace(/\s+/g, ' ').trim();

        // Division is after DOB or at the end
        const afterDob = afterSrn.substring(afterSrn.indexOf(dobMatch[0]) + dobMatch[0].length);
        const divMatch = afterDob.match(/\b([A-Z])\b/i);
        const section = divMatch ? divMatch[1].toUpperCase() : 'A';

        // Derive department from branch code in SRN
        let department = 'Computer Science & Engineering';
        if (srn.includes('BCS') || srn.includes('CSE')) department = 'Computer Science & Engineering';
        else if (srn.includes('BEC') || srn.includes('ECE')) department = 'Electronics & Communication Engineering';
        else if (srn.includes('BEE') || srn.includes('EEE')) department = 'Electrical & Electronics Engineering';
        else if (srn.includes('BME') || srn.includes('MEC')) department = 'Mechanical Engineering';
        else if (srn.includes('BCV') || srn.includes('CIV')) department = 'Civil Engineering';

        // Institutional email derived from SRN
        const email = `${srn.toLowerCase()}@kletech.ac.in`;

        parsedStudents.push({
          srn,
          name: cleanName || 'Student Name',
          dob,
          section,
          department,
          semester: 5,
          email,
          academicYear: '2025-2026',
        });
      }
    }

    // Check which students already exist in MongoDB
    const allSrns = parsedStudents.map((s) => s.srn);
    const existingUsers = await User.find({ srn: { $in: allSrns } }).select('srn email name dob').lean();
    const existingMap = new Map(existingUsers.map((u) => [u.srn, u]));

    const enrichedStudents = parsedStudents.map((s) => {
      const existing = existingMap.get(s.srn);
      return {
        ...s,
        alreadyExists: !!existing,
        existingId: existing?._id || null,
      };
    });

    return res.status(200).json({
      success: true,
      totalExtracted: enrichedStudents.length,
      existingCount: existingUsers.length,
      newCount: enrichedStudents.length - existingUsers.length,
      students: enrichedStudents,
    });
  } catch (err) {
    console.error('OCR Extraction error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to extract student data from image: ' + err.message,
    });
  } finally {
    if (worker) {
      try { await worker.terminate(); } catch {}
    }
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try { fs.unlinkSync(tempFilePath); } catch {}
    }
  }
};

// Bulk Register / Enroll Students with Date of Birth Password Authentication
export const bulkRegisterStudents = async (req, res, next) => {
  try {
    const { students, defaultSemester = 5, defaultAcademicYear = '2025-2026', defaultDepartment } = req.body;

    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No student records provided for enrollment.',
      });
    }

    let enrolledCount = 0;
    let updatedCount = 0;
    const errors = [];

    for (const student of students) {
      try {
        const cleanSrn = student.srn.trim().toUpperCase();
        const cleanEmail = student.email ? student.email.trim().toLowerCase() : `${cleanSrn.toLowerCase()}@kletech.ac.in`;
        const cleanDob = student.dob ? student.dob.trim() : '';
        const effectivePassword = cleanDob || '01/01/2006';

        // Check if student exists
        let user = await User.findOne({ $or: [{ srn: cleanSrn }, { email: cleanEmail }] });

        if (user) {
          // Update existing student
          user.name = student.name.trim() || user.name;
          user.dob = cleanDob || user.dob;
          user.section = student.section || user.section;
          user.semester = student.semester || defaultSemester || user.semester;
          user.department = student.department || defaultDepartment || user.department;
          user.academicYear = student.academicYear || defaultAcademicYear || user.academicYear;
          if (cleanDob && !user.dob) {
            user.passwordHash = await User.hashPassword(effectivePassword);
          }
          await user.save();
          updatedCount++;
        } else {
          // Create new student with DOB as password
          const passwordHash = await User.hashPassword(effectivePassword);
          await User.create({
            name: student.name.trim(),
            email: cleanEmail,
            passwordHash,
            role: 'STUDENT',
            srn: cleanSrn,
            dob: cleanDob,
            department: student.department || defaultDepartment || 'Computer Science & Engineering',
            semester: student.semester || defaultSemester || 5,
            section: student.section || 'A',
            academicYear: student.academicYear || defaultAcademicYear || '2025-2026',
            isActive: true,
          });
          enrolledCount++;
        }
      } catch (err) {
        errors.push({ srn: student.srn, error: err.message });
      }
    }

    // Rebuild DAA Search Index so new students immediately appear in search
    try {
      await searchEngine.initialize();
    } catch (e) {
      console.warn('DAA Re-index warning:', e.message);
    }

    // Audit Log
    await dbmsEngine.logAudit(
      req.user?._id,
      'ADMIN',
      'BULK_STUDENTS_ENROLLED',
      'User',
      null,
      { enrolledCount, updatedCount, totalSubmitted: students.length },
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: `Bulk enrollment completed. ${enrolledCount} enrolled, ${updatedCount} updated.`,
      enrolledCount,
      updatedCount,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err) {
    next(err);
  }
};

