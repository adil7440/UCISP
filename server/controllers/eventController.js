import { Event } from '../models/Event.js';
import { User } from '../models/User.js';
import { dbmsEngine } from '../engines/dbms/dbmsEngine.js';

// 1. Get all events with filters (semester, category, search, upcoming)
export const getEvents = async (req, res, next) => {
  try {
    const { category, semester, search, timeFilter = 'all', limit = 50 } = req.query;
    const query = { isActive: true };

    if (category && category !== 'All' && category !== 'ALL') {
      query.category = category;
    }

    // Filter by student semester
    if (semester && semester !== 'all' && semester !== 'ALL') {
      const semNum = parseInt(semester, 10);
      if (!isNaN(semNum)) {
        query.$or = [{ isAllSemesters: true }, { targetSemesters: semNum }];
      }
    }

    if (search && search.trim()) {
      query.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
        { venue: { $regex: search.trim(), $options: 'i' } },
        { organizer: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (timeFilter === 'upcoming') {
      query.date = { $gte: todayStr };
    } else if (timeFilter === 'past') {
      query.date = { $lt: todayStr };
    }

    const events = await Event.find(query)
      .populate('createdBy', 'name email designation department')
      .sort({ date: 1, startTime: 1 })
      .limit(parseInt(limit, 10))
      .lean();

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (err) {
    next(err);
  }
};

// 2. Get Single Event Details
export const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id)
      .populate('createdBy', 'name email designation department avatar')
      .lean();

    if (!event || !event.isActive) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (err) {
    next(err);
  }
};

// 3. Get Calendar Events for a given Month & Year (Powers the interactive calendar & red circles)
export const getCalendarEvents = async (req, res, next) => {
  try {
    const now = new Date();
    const year = req.query.year || now.getFullYear();
    const month = String(req.query.month || now.getMonth() + 1).padStart(2, '0');

    const prefix = `${year}-${month}`;
    const events = await Event.find({
      date: { $regex: `^${prefix}` },
      isActive: true,
    })
      .select('title date startTime endTime venue category eventType organizer targetSemesters isAllSemesters')
      .sort({ date: 1, startTime: 1 })
      .lean();

    // Map by date string YYYY-MM-DD
    const dateMap = {};
    for (const ev of events) {
      if (!dateMap[ev.date]) {
        dateMap[ev.date] = [];
      }
      dateMap[ev.date].push(ev);
    }

    return res.status(200).json({
      success: true,
      year: parseInt(year, 10),
      month: parseInt(month, 10),
      totalEvents: events.length,
      events,
      dateMap,
    });
  } catch (err) {
    next(err);
  }
};

// 4. Check Date Conflict (Checks if events are already planned on a given date)
export const checkDateConflict = async (req, res, next) => {
  try {
    const { date, excludeId } = req.query;
    if (!date) {
      return res.status(400).json({ success: false, message: 'Date is required.' });
    }

    const query = { date, isActive: true };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const conflictingEvents = await Event.find(query)
      .select('title date startTime endTime venue category organizer')
      .lean();

    return res.status(200).json({
      success: true,
      date,
      hasConflict: conflictingEvents.length > 0,
      conflictCount: conflictingEvents.length,
      events: conflictingEvents,
    });
  } catch (err) {
    next(err);
  }
};

// 5. Create Event (Admin or authorized Faculty)
export const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      shortDescription,
      category = 'Technical',
      eventType = 'Open to All',
      bannerImage,
      date,
      endDate,
      startTime,
      endTime,
      venue,
      organizer,
      targetSemesters,
      isAllSemesters = true,
      targetDepartments,
      registrationUrl,
      registrationDeadline,
      contactEmail,
      contactPhone,
      chiefGuest,
      prizes,
      tags,
    } = req.body;

    if (!title || !description || !date || !startTime || !venue) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, date, start time, and venue are required.',
      });
    }

    // Check if other events are already scheduled on this date for conflict warning
    const existingEventsOnDate = await Event.find({ date, isActive: true })
      .select('title startTime endTime venue')
      .lean();

    const normalizedSemesters =
      isAllSemesters || !targetSemesters || targetSemesters.length === 0
        ? [1, 2, 3, 4, 5, 6, 7, 8]
        : targetSemesters.map(Number);

    const event = await Event.create({
      title,
      description,
      shortDescription: shortDescription || description.slice(0, 180) + '...',
      category,
      eventType,
      bannerImage:
        bannerImage ||
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
      date,
      endDate: endDate || '',
      startTime,
      endTime: endTime || '',
      venue,
      organizer: organizer || 'College Student Council',
      targetSemesters: normalizedSemesters,
      isAllSemesters: Boolean(isAllSemesters || normalizedSemesters.length === 8),
      targetDepartments: targetDepartments || ['All'],
      registrationUrl: registrationUrl || '',
      registrationDeadline: registrationDeadline || '',
      contactEmail: contactEmail || req.user.email,
      contactPhone: contactPhone || '',
      chiefGuest: chiefGuest || '',
      prizes: prizes || '',
      tags: tags || [category],
      createdBy: req.user._id,
    });

    await dbmsEngine.logAudit(
      req.user._id,
      req.user.role,
      'CREATE_EVENT',
      'Event',
      event._id,
      { title, date, venue },
      req.ip
    );

    return res.status(201).json({
      success: true,
      message: 'College event published successfully.',
      event,
      hadDateConflict: existingEventsOnDate.length > 0,
      existingEventsOnDate,
    });
  } catch (err) {
    next(err);
  }
};

// 6. Update Event
export const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (req.user.role !== 'ADMIN' && event.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized to modify this event.' });
    }

    const updates = { ...req.body };
    if (updates.isAllSemesters) {
      updates.targetSemesters = [1, 2, 3, 4, 5, 6, 7, 8];
    }

    const updated = await Event.findByIdAndUpdate(id, updates, { new: true, runValidators: true });

    return res.status(200).json({
      success: true,
      message: 'Event updated successfully.',
      event: updated,
    });
  } catch (err) {
    next(err);
  }
};

// 7. Delete Event
export const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (req.user.role !== 'ADMIN' && event.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized to delete this event.' });
    }

    await Event.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Event removed successfully.',
    });
  } catch (err) {
    next(err);
  }
};

