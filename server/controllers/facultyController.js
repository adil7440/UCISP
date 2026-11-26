import { User } from '../models/User.js';
import { FacultyProfile } from '../models/FacultyProfile.js';
import { FacultyTimetable } from '../models/FacultyTimetable.js';
import { FacultyAvailability } from '../models/FacultyAvailability.js';
import { FacultyScheduleExceptions } from '../models/FacultyScheduleExceptions.js';
import {
  availabilityService,
  timeToMinutes,
  minutesToTime,
  doIntervalsOverlap,
} from '../services/availabilityService.js';
import { searchEngine } from '../engines/daa/searchEngine.js';
import { dbmsEngine } from '../engines/dbms/dbmsEngine.js';

// Helper to check faculty ownership
const verifyFacultyOwnership = (req, targetFacultyUserId) => {
  if (req.user.role === 'ADMIN') return true;
  return (
    req.user.role === 'FACULTY' &&
    req.user._id.toString() === targetFacultyUserId.toString()
  );
};

// 1. Search Faculty by Name, Department, Designation
export const searchFaculty = async (req, res, next) => {
  try {
    const { name, department, designation, limit = 20 } = req.query;

    const query = { role: 'FACULTY', isActive: true };

    if (name && name.trim()) {
      query.name = { $regex: name.trim(), $options: 'i' };
    }

    if (department && department !== 'All' && department !== 'ALL') {
      query.department = department;
    }

    if (designation && designation !== 'All') {
      query.designation = designation;
    }

    const facultyUsers = await User.find(query)
      .select('name email department designation facultyId avatar phone')
      .limit(parseInt(limit, 10))
      .lean();

    // Enrich with FacultyProfile data, current real-time status, and next available slot
    const results = await Promise.all(
      facultyUsers.map(async (u) => {
        let profile = await FacultyProfile.findOne({ userId: u._id }).lean();
        if (!profile) {
          // Auto-initialize default profile if not exists
          profile = await FacultyProfile.create({
            userId: u._id,
            facultyId: u.facultyId || `FAC-${u._id.toString().slice(-4)}`,
            name: u.name,
            email: u.email,
            department: u.department || 'General',
            designation: u.designation || 'Faculty Member',
            cabinNumber: 'Cabin Not Specified',
            officeLocation: 'Faculty Block',
          });
        }

        const currentStatus = await availabilityService.getCurrentStatus(u._id);
        const nextSlot = await availabilityService.getNextAvailableSlot(u._id);

        return {
          id: u._id,
          _id: u._id,
          userId: u._id,
          facultyId: u.facultyId || profile.facultyId,
          name: u.name,
          email: u.email,
          department: u.department,
          designation: u.designation,
          avatar: u.avatar,
          cabinNumber: profile.cabinNumber,
          officeLocation: profile.officeLocation,
          workingDays: profile.workingDays,
          workingHours: profile.workingHours,
          hasTimetableDoc: Boolean(profile.timetableDocument),
          currentStatus,
          nextSlot,
          nextAvailableSlot: nextSlot,
          // Nested objects for flexible access
          faculty: {
            _id: u._id,
            id: u._id,
            name: u.name,
            email: u.email,
            department: u.department,
            designation: u.designation,
            facultyId: u.facultyId || profile.facultyId,
          },
          profile,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: results.length,
      faculty: results,
      data: results,
    });
  } catch (err) {
    next(err);
  }
};

// 2. Get Single Faculty Details by User ID or Faculty Profile ID
export const getFacultyById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Handle 'me' alias for current logged in user
    let user = null;
    if (id === 'me' || id === 'current') {
      user = await User.findById(req.user._id).lean();
    } else {
      user = await User.findById(id).lean();
      if (!user || user.role !== 'FACULTY') {
        const byProf = await FacultyProfile.findById(id).lean();
        if (byProf) {
          user = await User.findById(byProf.userId).lean();
        } else {
          // Try finding by facultyId string
          const byFacultyId = await FacultyProfile.findOne({ facultyId: id }).lean();
          if (byFacultyId) {
            user = await User.findById(byFacultyId.userId).lean();
          }
        }
      }
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'Faculty record not found.' });
    }

    let profile = await FacultyProfile.findOne({ userId: user._id }).lean();
    if (!profile) {
      profile = await FacultyProfile.create({
        userId: user._id,
        facultyId: user.facultyId || `FAC-${user._id.toString().slice(-4)}`,
        name: user.name,
        email: user.email,
        department: user.department,
        designation: user.designation,
      });
    }

    const currentStatus = await availabilityService.getCurrentStatus(user._id);
    const nextSlot = await availabilityService.getNextAvailableSlot(user._id);
    const timetable = await FacultyTimetable.findOne({ facultyId: user._id }).lean();
    const availability = await FacultyAvailability.find({ facultyId: user._id }).lean();

    return res.status(200).json({
      success: true,
      data: {
        faculty: user,
        profile,
        timetable,
        availability,
        currentStatus,
        nextAvailableSlot: nextSlot,
      },
      faculty: {
        id: user._id,
        userId: user._id,
        facultyId: user.facultyId || profile.facultyId,
        name: user.name,
        email: user.email,
        department: user.department,
        designation: user.designation,
        avatar: user.avatar,
        phone: user.phone,
        cabinNumber: profile.cabinNumber,
        officeLocation: profile.officeLocation,
        workingDays: profile.workingDays,
        workingHours: profile.workingHours,
        timetableDocument: profile.timetableDocument,
        quickStatus: profile.quickStatus,
        currentStatus,
        nextSlot,
        nextAvailableSlot: nextSlot,
        timetable,
      },
      profile,
      timetable,
      currentStatus,
      nextAvailableSlot: nextSlot,
    });
  } catch (err) {
    next(err);
  }
};

// 3. Update Faculty Profile (Cabin number, Office location, Working hours)
export const updateFacultyProfile = async (req, res, next) => {
  try {
    const targetId = (req.params.id && req.params.id !== 'me') ? req.params.id : req.user._id;

    if (!verifyFacultyOwnership(req, targetId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only edit your own faculty profile.',
      });
    }

    const { cabinNumber, officeLocation, workingDays, workingHours, phone } = req.body;

    const profile = await FacultyProfile.findOneAndUpdate(
      { userId: targetId },
      {
        $set: {
          ...(cabinNumber !== undefined && { cabinNumber }),
          ...(officeLocation !== undefined && { officeLocation }),
          ...(workingDays !== undefined && { workingDays }),
          ...(workingHours !== undefined && { workingHours }),
          ...(phone !== undefined && { phone }),
        },
      },
      { new: true, upsert: true }
    );

    // Refresh in DAA Search Engine
    searchEngine.indexFacultyProfile(profile);

    return res.status(200).json({
      success: true,
      message: 'Faculty profile updated successfully.',
      profile,
    });
  } catch (err) {
    next(err);
  }
};

// 4. Get Faculty Weekly Timetable
export const getFacultyTimetable = async (req, res, next) => {
  try {
    const { id } = req.params;

    const timetable = await FacultyTimetable.findOne({ facultyId: id }).lean();
    const entries = timetable?.entries || [];

    // Group entries by day of week
    const byDay = {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
    };

    entries.forEach((entry) => {
      if (byDay[entry.dayOfWeek]) {
        byDay[entry.dayOfWeek].push(entry);
      }
    });

    // Sort entries on each day
    Object.keys(byDay).forEach((day) => {
      byDay[day].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    });

    return res.status(200).json({
      success: true,
      timetableId: timetable?._id,
      academicYear: timetable?.academicYear || '2025-2026',
      semester: timetable?.semester || 'Odd Semester',
      entries,
      byDay,
    });
  } catch (err) {
    next(err);
  }
};

// 5. Add Single Timetable Period (with conflict & overlap detection)
export const addTimetableEntry = async (req, res, next) => {
  try {
    const user = req.user;
    const {
      facultyId,
      dayOfWeek,
      startTime,
      endTime,
      subjectName,
      department,
      semester,
      section,
      roomNumber,
      activityType = 'LECTURE',
      description = '',
    } = req.body;

    const targetFacultyId = facultyId || user._id;

    if (!verifyFacultyOwnership(req, targetFacultyId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only edit your own timetable.',
      });
    }

    if (!dayOfWeek || !startTime || !endTime || !subjectName) {
      return res.status(400).json({
        success: false,
        message: 'Day of week, start time, end time, and subject name are required.',
      });
    }

    const sMins = timeToMinutes(startTime);
    const eMins = timeToMinutes(endTime);

    if (sMins >= eMins) {
      return res.status(400).json({
        success: false,
        message: 'Start time must be strictly before end time.',
      });
    }

    let timetable = await FacultyTimetable.findOne({ facultyId: targetFacultyId });
    if (!timetable) {
      timetable = await FacultyTimetable.create({
        facultyId: targetFacultyId,
        entries: [],
      });
    }

    // Overlap conflict detection
    const conflictingEntry = timetable.entries.find(
      (e) =>
        e.dayOfWeek === dayOfWeek &&
        doIntervalsOverlap(sMins, eMins, e.startTime, e.endTime)
    );

    if (conflictingEntry) {
      return res.status(409).json({
        success: false,
        conflict: true,
        message: `Schedule Conflict: You already have "${conflictingEntry.subjectName}" (${conflictingEntry.activityType}) scheduled from ${conflictingEntry.startTime} to ${conflictingEntry.endTime} on ${dayOfWeek}.`,
        conflictingEntry,
      });
    }

    const normStartTime = minutesToTime(sMins);
    const normEndTime = minutesToTime(eMins);
    const normActivityType = (activityType || 'LECTURE').toUpperCase();
    const validActivities = ['LECTURE', 'LAB', 'TUTORIAL', 'MEETING', 'BREAK', 'OTHER'];
    const finalActivityType = validActivities.includes(normActivityType) ? normActivityType : 'LECTURE';

    const newEntry = {
      dayOfWeek,
      startTime: normStartTime,
      endTime: normEndTime,
      subjectName,
      department: department || '',
      semester: semester ? (parseInt(semester, 10) || 5) : 5,
      section: section || '',
      roomNumber: roomNumber || '',
      activityType: finalActivityType,
      description,
    };

    timetable.entries.push(newEntry);
    await timetable.save();

    await dbmsEngine.logAudit(
      user._id,
      user.role,
      'ADD_TIMETABLE_ENTRY',
      'FacultyTimetable',
      timetable._id,
      { dayOfWeek, startTime, endTime, subjectName },
      req.ip
    );

    return res.status(201).json({
      success: true,
      message: 'Timetable entry added successfully.',
      entry: timetable.entries[timetable.entries.length - 1],
    });
  } catch (err) {
    next(err);
  }
};

// 6. Edit Timetable Period
export const updateTimetableEntry = async (req, res, next) => {
  try {
    const { id } = req.params; // Entry ID
    const user = req.user;
    const {
      facultyId,
      dayOfWeek,
      startTime,
      endTime,
      subjectName,
      department,
      semester,
      section,
      roomNumber,
      activityType,
      description,
    } = req.body;

    const timetable = await FacultyTimetable.findOne({ 'entries._id': id });
    if (!timetable) {
      return res.status(404).json({ success: false, message: 'Timetable entry not found.' });
    }

    if (!verifyFacultyOwnership(req, timetable.facultyId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only edit your own timetable.',
      });
    }

    const sMins = timeToMinutes(startTime);
    const eMins = timeToMinutes(endTime);

    if (sMins >= eMins) {
      return res.status(400).json({
        success: false,
        message: 'Start time must be strictly before end time.',
      });
    }

    // Overlap conflict detection against other entries (excluding this entry itself)
    const conflictingEntry = timetable.entries.find(
      (e) =>
        e._id.toString() !== id &&
        e.dayOfWeek === dayOfWeek &&
        doIntervalsOverlap(sMins, eMins, e.startTime, e.endTime)
    );

    if (conflictingEntry) {
      return res.status(409).json({
        success: false,
        conflict: true,
        message: `Schedule Conflict: Overlaps with existing "${conflictingEntry.subjectName}" scheduled from ${conflictingEntry.startTime} to ${conflictingEntry.endTime} on ${dayOfWeek}.`,
        conflictingEntry,
      });
    }

    const normStartTime = minutesToTime(sMins);
    const normEndTime = minutesToTime(eMins);
    const normActivityType = (activityType || 'LECTURE').toUpperCase();
    const validActivities = ['LECTURE', 'LAB', 'TUTORIAL', 'MEETING', 'BREAK', 'OTHER'];
    const finalActivityType = validActivities.includes(normActivityType) ? normActivityType : 'LECTURE';

    const entry = timetable.entries.id(id);
    if (dayOfWeek) entry.dayOfWeek = dayOfWeek;
    if (startTime) entry.startTime = normStartTime;
    if (endTime) entry.endTime = normEndTime;
    if (subjectName) entry.subjectName = subjectName;
    if (department !== undefined) entry.department = department;
    if (semester !== undefined) entry.semester = parseInt(semester, 10) || 5;
    if (section !== undefined) entry.section = section;
    if (roomNumber !== undefined) entry.roomNumber = roomNumber;
    if (activityType) entry.activityType = finalActivityType;
    if (description !== undefined) entry.description = description;

    await timetable.save();

    return res.status(200).json({
      success: true,
      message: 'Timetable entry updated successfully.',
      entry,
    });
  } catch (err) {
    next(err);
  }
};

// 7. Delete Timetable Period
export const deleteTimetableEntry = async (req, res, next) => {
  try {
    const { id } = req.params; // Entry ID
    const timetable = await FacultyTimetable.findOne({ 'entries._id': id });
    if (!timetable) {
      return res.status(404).json({ success: false, message: 'Timetable entry not found.' });
    }

    if (!verifyFacultyOwnership(req, timetable.facultyId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only delete your own timetable entries.',
      });
    }

    timetable.entries.pull(id);
    await timetable.save();

    return res.status(200).json({
      success: true,
      message: 'Timetable entry deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

// 8. Upload Existing Timetable Reference Document (PDF / Image)
export const uploadTimetableDocument = async (req, res, next) => {
  try {
    const targetId = (req.params.id && req.params.id !== 'me') ? req.params.id : req.user._id;

    if (!verifyFacultyOwnership(req, targetId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only upload timetable documents for your own profile.',
      });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    const docMeta = {
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      url: `/api/files/download-raw/${req.file.filename}?name=${encodeURIComponent(req.file.originalname)}`,
      uploadedAt: new Date(),
    };

    const profile = await FacultyProfile.findOneAndUpdate(
      { userId: targetId },
      { $set: { timetableDocument: docMeta } },
      { new: true, upsert: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Reference timetable uploaded successfully.',
      timetableDocument: docMeta,
    });
  } catch (err) {
    next(err);
  }
};

// 9. Get Confirmed Cabin Availability Slots
export const getFacultyAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { dayOfWeek } = req.query;

    const query = { facultyId: id };
    if (dayOfWeek) query.dayOfWeek = dayOfWeek;

    const availabilitySlots = await FacultyAvailability.find(query)
      .sort({ dayOfWeek: 1, startTime: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: availabilitySlots.length,
      availabilitySlots,
    });
  } catch (err) {
    next(err);
  }
};

// 10. Confirm / Create Cabin Availability Slot
export const createFacultyAvailability = async (req, res, next) => {
  try {
    const user = req.user;
    const { facultyId, dayOfWeek, startTime, endTime, availabilityStatus = 'AVAILABLE_IN_CABIN', location, description } = req.body;
    const targetFacultyId = facultyId || user._id;

    if (!verifyFacultyOwnership(req, targetFacultyId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only confirm availability for your own account.',
      });
    }

    if (!dayOfWeek || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Day of week, start time, and end time are required.',
      });
    }

    if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
      return res.status(400).json({
        success: false,
        message: 'Start time must be strictly before end time.',
      });
    }

    const slot = await FacultyAvailability.create({
      facultyId: targetFacultyId,
      dayOfWeek,
      startTime,
      endTime,
      availabilityStatus,
      location: location || '',
      description: description || 'Confirmed cabin availability',
    });

    return res.status(201).json({
      success: true,
      message: 'Cabin availability slot confirmed successfully.',
      slot,
    });
  } catch (err) {
    next(err);
  }
};

// 11. Delete Cabin Availability Slot
export const deleteFacultyAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const slot = await FacultyAvailability.findById(id);

    if (!slot) {
      return res.status(404).json({ success: false, message: 'Availability slot not found.' });
    }

    if (!verifyFacultyOwnership(req, slot.facultyId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only delete your own availability slots.',
      });
    }

    await FacultyAvailability.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Cabin availability slot deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

// 12. Temporary Quick Status Override ("Available Now", "Busy Now", "Unavailable Today", etc.)
export const setQuickStatus = async (req, res, next) => {
  try {
    const targetId = (req.params.id && req.params.id !== 'me') ? req.params.id : req.user._id;
    const { status, note, message, durationHours = 2 } = req.body;
    const noteText = note !== undefined ? note : (message !== undefined ? message : '');

    if (!verifyFacultyOwnership(req, targetId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only update your own quick status.',
      });
    }

    let expiresAt = null;
    if (req.body.expiresAt) {
      expiresAt = new Date(req.body.expiresAt);
    } else if (durationHours && durationHours > 0) {
      expiresAt = new Date(Date.now() + durationHours * 3600 * 1000);
    } else if (status === 'UNAVAILABLE_TODAY') {
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      expiresAt = endOfDay;
    }

    const profile = await FacultyProfile.findOneAndUpdate(
      { userId: targetId },
      {
        $set: {
          quickStatus: {
            status: status === 'UNAVAILABLE_TODAY' ? 'UNAVAILABLE' : status,
            note: noteText,
            message: noteText,
            expiresAt,
            updatedAt: new Date(),
          },
        },
      },
      { new: true, upsert: true }
    );

    return res.status(200).json({
      success: true,
      message: `Status updated to "${status}".`,
      quickStatus: profile.quickStatus,
    });
  } catch (err) {
    next(err);
  }
};

// 13. Clear Quick Status
export const clearQuickStatus = async (req, res, next) => {
  try {
    const targetId = (req.params.id && req.params.id !== 'me') ? req.params.id : req.user._id;

    if (!verifyFacultyOwnership(req, targetId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized.',
      });
    }

    const profile = await FacultyProfile.findOneAndUpdate(
      { userId: targetId },
      {
        $set: {
          quickStatus: {
            status: 'DEFAULT',
            note: '',
            message: '',
            expiresAt: null,
            updatedAt: new Date(),
          },
        },
      },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Quick status cleared. Reverted to standard schedule.',
    });
  } catch (err) {
    next(err);
  }
};

// 14. Schedule Exceptions Management
export const getScheduleExceptions = async (req, res, next) => {
  try {
    const { id } = req.params;
    const exceptions = await FacultyScheduleExceptions.find({ facultyId: id })
      .sort({ date: 1, startTime: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: exceptions.length,
      exceptions,
    });
  } catch (err) {
    next(err);
  }
};

export const createScheduleException = async (req, res, next) => {
  try {
    const user = req.user;
    const { facultyId, date, startTime, endTime, exceptionType, reason } = req.body;
    const targetFacultyId = facultyId || user._id;

    if (!verifyFacultyOwnership(req, targetFacultyId)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only record exceptions for your own schedule.',
      });
    }

    const exception = await FacultyScheduleExceptions.create({
      facultyId: targetFacultyId,
      date: new Date(date),
      startTime: startTime || '08:00',
      endTime: endTime || '17:00',
      exceptionType,
      reason: reason || '',
      createdBy: user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Schedule exception created successfully.',
      exception,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteScheduleException = async (req, res, next) => {
  try {
    const { id } = req.params;
    const exception = await FacultyScheduleExceptions.findById(id);
    if (!exception) {
      return res.status(404).json({ success: false, message: 'Exception not found.' });
    }

    if (!verifyFacultyOwnership(req, exception.facultyId)) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    await FacultyScheduleExceptions.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Schedule exception removed.',
    });
  } catch (err) {
    next(err);
  }
};

// 15. Calculate Free Slots for a Specific Day
export const getDailyFreeSlots = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { dayOfWeek = 'Monday', date } = req.query;

    const timeline = await availabilityService.getDailyTimeline(id, dayOfWeek, date);

    return res.status(200).json({
      success: true,
      dayOfWeek,
      date,
      workingHours: timeline.workingHours,
      freeIntervals: timeline.freeIntervals,
      cabinSlots: timeline.cabinSlots,
      timeline: timeline.timeline,
    });
  } catch (err) {
    next(err);
  }
};

// 16. Find Suitable Meeting Slots
export const getMeetingSlots = async (req, res, next) => {
  try {
    const { id } = req.params;
    let targetUserId = id;
    if (id === 'me') {
      targetUserId = req.user._id;
    } else {
      const user = await User.findById(id).lean();
      if (!user) {
        const prof = await FacultyProfile.findById(id).lean();
        if (prof) targetUserId = prof.userId;
      }
    }

    const dayOfWeek =
      req.body?.day || req.body?.dayOfWeek || req.query?.day || req.query?.dayOfWeek || 'Monday';
    const startTime = req.body?.startTime || req.query?.startTime || '08:00 AM';
    const endTime = req.body?.endTime || req.query?.endTime || '05:00 PM';

    const meetingAnalysis = await availabilityService.findMeetingSlots(
      targetUserId,
      dayOfWeek,
      startTime,
      endTime
    );

    return res.status(200).json({
      success: true,
      facultyId: id,
      dayOfWeek,
      data: meetingAnalysis,
      ...meetingAnalysis,
    });
  } catch (err) {
    next(err);
  }
};

// 17. Next Available Slot
export const getNextAvailableSlot = async (req, res, next) => {
  try {
    const { id } = req.params;
    const nextSlot = await availabilityService.getNextAvailableSlot(id);

    return res.status(200).json({
      success: true,
      facultyId: id,
      nextSlot,
    });
  } catch (err) {
    next(err);
  }
};
