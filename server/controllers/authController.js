import { User } from '../models/User.js';
import { webEngine } from '../engines/web/webEngine.js';
import { dbmsEngine } from '../engines/dbms/dbmsEngine.js';

const formatUser = (user) => ({
  id: user._id.toString(),
  _id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  srn: user.srn,
  dob: user.dob,
  department: user.department,
  semester: user.semester,
  section: user.section,
  academicYear: user.academicYear,
  facultyId: user.facultyId,
  designation: user.designation,
  avatar: user.avatar,
});

// Login Controller (supports login via College Email or Student SRN)
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email/SRN and password.',
      });
    }

    const cleanInput = email.trim();
    // Allow login via email OR student SRN
    const user = await User.findOne({
      $or: [
        { email: cleanInput.toLowerCase() },
        { srn: cleanInput.toUpperCase() },
      ],
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User account not found.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Log audit
    await dbmsEngine.logAudit(user._id, user.role, 'USER_LOGIN', 'User', user._id, { email: user.email }, req.ip);

    const token = webEngine.generateToken(user);

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// Current Authenticated User Profile
export const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: formatUser(req.user),
    });
  } catch (err) {
    next(err);
  }
};

// Logout Controller
export const logout = async (req, res, next) => {
  try {
    if (req.user) {
      await dbmsEngine.logAudit(req.user._id, req.user.role, 'USER_LOGOUT', 'User', req.user._id, {}, req.ip);
    }
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    next(err);
  }
};

// Password recovery / reset workflow
export const forgotPassword = async (req, res, next) => {
  try {
    const { email, srn, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email and new password are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const query = { email: cleanEmail };
    // If student, verify SRN as secondary identity factor
    if (srn) {
      query.srn = srn.trim().toUpperCase();
    }

    const user = await User.findOne(query);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No user account found matching the provided credentials.',
      });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();

    await dbmsEngine.logAudit(user._id, user.role, 'PASSWORD_RESET', 'User', user._id, { email: user.email }, req.ip);

    return res.status(200).json({
      success: true,
      message: 'Password has been successfully updated. You may now log in.',
    });
  } catch (err) {
    next(err);
  }
};

// Student registration (Admin provisioning)
export const registerStudent = async (req, res, next) => {
  try {
    const { name, email, password, srn, dob, department, semester, section, academicYear } = req.body;

    const cleanSrn = srn ? srn.trim().toUpperCase() : '';
    const cleanEmail = email ? email.trim().toLowerCase() : (cleanSrn ? `${cleanSrn.toLowerCase()}@kletech.ac.in` : '');
    const cleanDob = dob ? dob.trim() : '';
    const effectivePassword = password || cleanDob || '01/01/2006';

    if (!name || !cleanSrn) {
      return res.status(400).json({
        success: false,
        message: 'Name and SRN are mandatory fields.',
      });
    }

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email already registered.' });
    }

    const existingSrn = await User.findOne({ srn: cleanSrn });
    if (existingSrn) {
      return res.status(400).json({ success: false, message: `SRN '${cleanSrn}' is already registered.` });
    }

    const passwordHash = await User.hashPassword(effectivePassword);
    const student = await User.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role: 'STUDENT',
      srn: cleanSrn,
      dob: cleanDob,
      department: department || 'Computer Science & Engineering',
      semester: semester || 5,
      section: section || 'A',
      academicYear: academicYear || '2025-2026',
    });

    await dbmsEngine.logAudit(req.user?._id, 'ADMIN', 'STUDENT_PROVISIONED', 'User', student._id, { srn: cleanSrn }, req.ip);

    return res.status(201).json({
      success: true,
      message: `Student account for ${name} (${cleanSrn}) created successfully.`,
      student,
    });
  } catch (err) {
    next(err);
  }
};

// Faculty registration (Admin provisioning)
export const registerFaculty = async (req, res, next) => {
  try {
    const { name, email, password, facultyId, department, designation } = req.body;

    if (!name || !email || !password || !facultyId) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and Faculty ID are required.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanFacId = facultyId.trim().toUpperCase();

    const existing = await User.findOne({ $or: [{ email: cleanEmail }, { facultyId: cleanFacId }] });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email or Faculty ID already exists.',
      });
    }

    const passwordHash = await User.hashPassword(password);
    const faculty = await User.create({
      name,
      email: cleanEmail,
      passwordHash,
      role: 'FACULTY',
      facultyId: cleanFacId,
      department: department || 'Computer Science & Engineering',
      designation: designation || 'Assistant Professor',
    });

    await dbmsEngine.logAudit(req.user?._id, 'ADMIN', 'FACULTY_PROVISIONED', 'User', faculty._id, { facultyId: cleanFacId }, req.ip);

    return res.status(201).json({
      success: true,
      message: `Faculty account for ${name} (${cleanFacId}) created successfully.`,
      faculty,
    });
  } catch (err) {
    next(err);
  }
};

