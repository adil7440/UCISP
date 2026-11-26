import { FacultyProfile } from '../models/FacultyProfile.js';
import { FacultyTimetable } from '../models/FacultyTimetable.js';
import { FacultyAvailability } from '../models/FacultyAvailability.js';
import { FacultyScheduleExceptions } from '../models/FacultyScheduleExceptions.js';

// Helper: Convert "HH:MM" (or "HH:MM AM/PM") string to minutes from midnight
export const timeToMinutes = (timeStr) => {
  if (typeof timeStr === 'number') return timeStr;
  if (!timeStr || typeof timeStr !== 'string') return 0;
  const clean = timeStr.trim().toUpperCase();
  const isPM = clean.includes('PM');
  const isAM = clean.includes('AM');
  const numPart = clean.replace(/[^\d:]/g, '');
  let [hours, minutes] = numPart.split(':').map(Number);
  hours = hours || 0;
  minutes = minutes || 0;
  if (isPM && hours < 12) {
    hours += 12;
  } else if (isAM && hours === 12) {
    hours = 0;
  }
  return hours * 60 + minutes;
};

// Helper: Convert minutes from midnight back to "HH:MM"
export const minutesToTime = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const hStr = String(hours).padStart(2, '0');
  const mStr = String(minutes).padStart(2, '0');
  return `${hStr}:${mStr}`;
};

// Helper: Check if two time intervals overlap
export const doIntervalsOverlap = (startA, endA, startB, endB) => {
  const sA = typeof startA === 'number' ? startA : timeToMinutes(startA);
  const eA = typeof endA === 'number' ? endA : timeToMinutes(endA);
  const sB = typeof startB === 'number' ? startB : timeToMinutes(startB);
  const eB = typeof endB === 'number' ? endB : timeToMinutes(endB);
  return Math.max(sA, sB) < Math.min(eA, eB);
};

export const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

class AvailabilityService {
  // Get Day of Week name from a Date object
  getDayName(date = new Date()) {
    return DAYS_OF_WEEK[date.getDay()];
  }

  // Calculate complete timeline of activities & free periods for a faculty member on a day
  async getDailyTimeline(facultyUserId, dayOfWeek, specificDate = null) {
    // 1. Fetch Faculty Profile
    const profile = await FacultyProfile.findOne({ userId: facultyUserId }).lean();
    const workStart = profile?.workingHours?.start || '08:00';
    const workEnd = profile?.workingHours?.end || '17:00';
    const workingDays = profile?.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    const workStartMins = timeToMinutes(workStart);
    const workEndMins = timeToMinutes(workEnd);

    // If day is non-working
    if (!workingDays.includes(dayOfWeek)) {
      return {
        dayOfWeek,
        date: specificDate,
        isWorkingDay: false,
        timeline: [
          {
            startTime: workStart,
            endTime: workEnd,
            status: 'UNAVAILABLE',
            title: 'Non-Working Day',
            description: 'Faculty schedule is off-duty on this day.',
          },
        ],
        freeIntervals: [],
        cabinSlots: [],
      };
    }

    // 2. Fetch exceptions for specific date if provided
    let exceptions = [];
    if (specificDate) {
      const d = new Date(specificDate);
      d.setHours(0, 0, 0, 0);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);

      exceptions = await FacultyScheduleExceptions.find({
        facultyId: facultyUserId,
        date: { $gte: d, $lt: nextD },
      }).lean();
    }

    // Check for full-day leave
    const fullDayLeave = exceptions.find(e => e.exceptionType === 'LEAVE');
    if (fullDayLeave) {
      return {
        dayOfWeek,
        date: specificDate,
        isWorkingDay: true,
        timeline: [
          {
            startTime: workStart,
            endTime: workEnd,
            status: 'ON_LEAVE',
            title: 'On Leave',
            description: fullDayLeave.reason || 'Faculty is on approved academic/personal leave.',
          },
        ],
        freeIntervals: [],
        cabinSlots: [],
      };
    }

    // 3. Fetch Timetable Entries for this day
    const timetableDoc = await FacultyTimetable.findOne({ facultyId: facultyUserId }).lean();
    const dayEntries = (timetableDoc?.entries || [])
      .filter(e => e.dayOfWeek === dayOfWeek)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    // 4. Fetch Confirmed Cabin Availability slots
    const cabinAvailabilities = await FacultyAvailability.find({
      facultyId: facultyUserId,
      dayOfWeek,
      availabilityStatus: 'AVAILABLE_IN_CABIN',
    }).lean();

    // 5. Build list of busy/booked intervals
    const bookedIntervals = [];

    // Add timetable entries
    for (const entry of dayEntries) {
      const sM = timeToMinutes(entry.startTime);
      const eM = timeToMinutes(entry.endTime);
      bookedIntervals.push({
        start: sM,
        end: eM,
        status: entry.activityType === 'BREAK' ? 'BREAK' : 'LECTURE',
        title: entry.subjectName,
        subjectName: entry.subjectName,
        department: entry.department,
        semester: entry.semester,
        section: entry.section,
        roomNumber: entry.roomNumber,
        activityType: entry.activityType,
        description: entry.description,
      });
    }

    // Add exceptions
    for (const exc of exceptions) {
      const sM = timeToMinutes(exc.startTime);
      const eM = timeToMinutes(exc.endTime);
      bookedIntervals.push({
        start: sM,
        end: eM,
        status: exc.exceptionType,
        title: exc.reason || exc.exceptionType,
        description: exc.reason,
      });
    }

    // Sort booked intervals chronologically
    bookedIntervals.sort((a, b) => a.start - b.start);

    // 6. Compute timeline slots within working hours
    const timeline = [];
    let pointer = workStartMins;

    for (const b of bookedIntervals) {
      // If there is a gap between pointer and next booked interval, that's free time!
      if (b.start > pointer) {
        const gapStart = pointer;
        const gapEnd = b.start;

        // Check if any confirmed cabin availability slots overlap with this gap
        const matchingCabinSlots = cabinAvailabilities.filter(c =>
          doIntervalsOverlap(gapStart, gapEnd, c.startTime, c.endTime)
        );

        if (matchingCabinSlots.length === 0) {
          // Pure timetable-based free period
          timeline.push({
            startTime: minutesToTime(gapStart),
            endTime: minutesToTime(gapEnd),
            status: 'FREE',
            title: 'Timetable Free Period',
            description: 'No academic lecture or meeting scheduled.',
          });
        } else {
          // Split the gap into cabin availability slices and standard free slices
          let gapPointer = gapStart;
          for (const c of matchingCabinSlots) {
            const cStart = Math.max(gapStart, timeToMinutes(c.startTime));
            const cEnd = Math.min(gapEnd, timeToMinutes(c.endTime));

            if (cStart > gapPointer) {
              timeline.push({
                startTime: minutesToTime(gapPointer),
                endTime: minutesToTime(cStart),
                status: 'FREE',
                title: 'Timetable Free Period',
                description: 'No lecture scheduled.',
              });
            }

            timeline.push({
              startTime: minutesToTime(cStart),
              endTime: minutesToTime(cEnd),
              status: 'AVAILABLE_IN_CABIN',
              title: 'Confirmed Cabin Availability',
              location: c.location || profile?.cabinNumber || 'Faculty Cabin',
              description: c.description || 'Faculty has confirmed presence in office cabin.',
            });

            gapPointer = cEnd;
          }

          if (gapPointer < gapEnd) {
            timeline.push({
              startTime: minutesToTime(gapPointer),
              endTime: minutesToTime(gapEnd),
              status: 'FREE',
              title: 'Timetable Free Period',
              description: 'No lecture scheduled.',
            });
          }
        }
      }

      // Add the booked interval itself
      timeline.push({
        startTime: minutesToTime(b.start),
        endTime: minutesToTime(b.end),
        status: b.status,
        title: b.title,
        subjectName: b.subjectName,
        roomNumber: b.roomNumber,
        activityType: b.activityType,
        section: b.section,
        description: b.description,
      });

      pointer = Math.max(pointer, b.end);
    }

    // Handle remaining free time until workEnd
    if (pointer < workEndMins) {
      const gapStart = pointer;
      const gapEnd = workEndMins;

      const matchingCabinSlots = cabinAvailabilities.filter(c =>
        doIntervalsOverlap(gapStart, gapEnd, c.startTime, c.endTime)
      );

      if (matchingCabinSlots.length === 0) {
        timeline.push({
          startTime: minutesToTime(gapStart),
          endTime: minutesToTime(gapEnd),
          status: 'FREE',
          title: 'Timetable Free Period',
          description: 'No lecture scheduled.',
        });
      } else {
        let gapPointer = gapStart;
        for (const c of matchingCabinSlots) {
          const cStart = Math.max(gapStart, timeToMinutes(c.startTime));
          const cEnd = Math.min(gapEnd, timeToMinutes(c.endTime));

          if (cStart > gapPointer) {
            timeline.push({
              startTime: minutesToTime(gapPointer),
              endTime: minutesToTime(cStart),
              status: 'FREE',
              title: 'Timetable Free Period',
              description: 'No lecture scheduled.',
            });
          }

          timeline.push({
            startTime: minutesToTime(cStart),
            endTime: minutesToTime(cEnd),
            status: 'AVAILABLE_IN_CABIN',
            title: 'Confirmed Cabin Availability',
            location: c.location || profile?.cabinNumber || 'Faculty Cabin',
            description: c.description || 'Faculty has confirmed presence in office cabin.',
          });

          gapPointer = cEnd;
        }

        if (gapPointer < gapEnd) {
          timeline.push({
            startTime: minutesToTime(gapPointer),
            endTime: minutesToTime(gapEnd),
            status: 'FREE',
            title: 'Timetable Free Period',
            description: 'No lecture scheduled.',
          });
        }
      }
    }

    const freeIntervals = timeline.filter(t => t.status === 'FREE');
    const cabinSlots = timeline.filter(t => t.status === 'AVAILABLE_IN_CABIN');

    return {
      dayOfWeek,
      date: specificDate,
      isWorkingDay: true,
      workingHours: { start: workStart, end: workEnd },
      timeline,
      freeIntervals,
      cabinSlots,
    };
  }

  // Calculate current real-time status of a faculty member
  async getCurrentStatus(facultyUserId) {
    const now = new Date();
    const currentDay = this.getDayName(now);
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const currentTimeStr = minutesToTime(currentMins);

    const profile = await FacultyProfile.findOne({ userId: facultyUserId }).lean();
    if (!profile) {
      return { status: 'UNAVAILABLE', label: 'Profile Not Configured', details: '' };
    }

    // 1. Check temporary quick status if active and not expired
    if (profile.quickStatus && profile.quickStatus.status !== 'DEFAULT') {
      const expires = profile.quickStatus.expiresAt ? new Date(profile.quickStatus.expiresAt) : null;
      if (!expires || expires > now) {
        return {
          status: profile.quickStatus.status,
          label: this.getStatusLabel(profile.quickStatus.status),
          note: profile.quickStatus.note || 'Temporary faculty status update',
          isTemporary: true,
          expiresAt: expires,
        };
      }
    }

    // 2. Evaluate daily timeline for right now
    const daily = await this.getDailyTimeline(facultyUserId, currentDay, now);

    if (!daily.isWorkingDay) {
      return {
        status: 'UNAVAILABLE',
        label: 'Off-Duty (Non-Working Day)',
        details: 'Not scheduled on campus today.',
      };
    }

    const workStartMins = timeToMinutes(daily.workingHours?.start || '08:00');
    const workEndMins = timeToMinutes(daily.workingHours?.end || '17:00');

    if (currentMins < workStartMins) {
      return {
        status: 'UNAVAILABLE',
        label: `Off-Duty (Starts at ${daily.workingHours?.start})`,
        details: 'Faculty working hours have not started yet.',
      };
    }

    if (currentMins >= workEndMins) {
      return {
        status: 'UNAVAILABLE',
        label: 'Off-Duty (Completed for Today)',
        details: 'Faculty working hours ended for today.',
      };
    }

    // Find slot covering current time
    const currentSlot = daily.timeline.find(slot => {
      const sM = timeToMinutes(slot.startTime);
      const eM = timeToMinutes(slot.endTime);
      return currentMins >= sM && currentMins < eM;
    });

    if (currentSlot) {
      return {
        status: currentSlot.status,
        label: this.getStatusLabel(currentSlot.status, currentSlot),
        details: currentSlot.title || currentSlot.description,
        roomNumber: currentSlot.roomNumber,
        location: currentSlot.location || profile.cabinNumber,
        until: currentSlot.endTime,
      };
    }

    return {
      status: 'FREE',
      label: 'Currently Free',
      details: 'No scheduled lectures or meetings at this moment.',
      location: profile.cabinNumber,
    };
  }

  // Calculate Next Available Time Slot (Confirmed Cabin slot or Timetable Free slot)
  async getNextAvailableSlot(facultyUserId) {
    const now = new Date();
    const currentDayIndex = now.getDay();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    const profile = await FacultyProfile.findOne({ userId: facultyUserId }).lean();
    if (!profile) return null;

    // Scan up to 7 consecutive days starting from today
    for (let offset = 0; offset < 7; offset++) {
      const targetDate = new Date(now);
      targetDate.setDate(targetDate.getDate() + offset);
      const dayName = this.getDayName(targetDate);

      const daily = await this.getDailyTimeline(facultyUserId, dayName, targetDate);
      if (!daily.isWorkingDay) continue;

      const availableSlots = daily.timeline.filter(t =>
        t.status === 'AVAILABLE_IN_CABIN' || t.status === 'FREE'
      );

      for (const slot of availableSlots) {
        const slotStartMins = timeToMinutes(slot.startTime);
        // If searching today, the slot start must be in the future (or current if still valid)
        if (offset === 0 && slotStartMins <= currentMins) {
          const slotEndMins = timeToMinutes(slot.endTime);
          if (slotEndMins <= currentMins) continue;
        }

        const isCabin = slot.status === 'AVAILABLE_IN_CABIN';
        return {
          dayOfWeek: dayName,
          date: targetDate.toISOString().split('T')[0],
          startTime: offset === 0 && slotStartMins < currentMins ? minutesToTime(currentMins) : slot.startTime,
          endTime: slot.endTime,
          type: isCabin ? 'CONFIRMED_CABIN' : 'TIMETABLE_FREE',
          label: isCabin ? 'Confirmed Cabin Availability' : 'Timetable Free Period',
          location: isCabin ? slot.location || profile.cabinNumber : `Campus / Office (${profile.cabinNumber})`,
          isToday: offset === 0,
        };
      }
    }

    return null;
  }

  // Find Suitable Meeting Slots within a preferred range on a day
  async findMeetingSlots(facultyUserId, dayOfWeek, preferredStartTime = '09:00', preferredEndTime = '17:00') {
    const daily = await this.getDailyTimeline(facultyUserId, dayOfWeek);
    const prefStartMins = timeToMinutes(preferredStartTime);
    const prefEndMins = timeToMinutes(preferredEndTime);

    const matchingSlots = [];

    for (const slot of daily.timeline) {
      const sM = timeToMinutes(slot.startTime);
      const eM = timeToMinutes(slot.endTime);

      if (doIntervalsOverlap(sM, eM, prefStartMins, prefEndMins)) {
        const effectiveStart = minutesToTime(Math.max(sM, prefStartMins));
        const effectiveEnd = minutesToTime(Math.min(eM, prefEndMins));

        matchingSlots.push({
          startTime: effectiveStart,
          endTime: effectiveEnd,
          originalStartTime: slot.startTime,
          originalEndTime: slot.endTime,
          status: slot.status,
          title: slot.title,
          isRecommendedForMeeting: slot.status === 'AVAILABLE_IN_CABIN',
          isFree: slot.status === 'FREE',
          location: slot.location,
          description: slot.description,
        });
      }
    }

    const confirmedCabinSlots = matchingSlots.filter((s) => s.status === 'AVAILABLE_IN_CABIN');
    const timetableFreeSlots = matchingSlots.filter((s) => s.status === 'FREE');
    const busySlots = matchingSlots
      .filter((s) => s.status !== 'FREE' && s.status !== 'AVAILABLE_IN_CABIN')
      .map((s) => ({
        ...s,
        subjectName: s.title,
        roomNumber: s.location,
        activityType: s.status,
      }));

    const recommendedSlot =
      confirmedCabinSlots.length > 0
        ? {
            ...confirmedCabinSlots[0],
            type: 'CONFIRMED_CABIN',
          }
        : timetableFreeSlots.length > 0
        ? {
            ...timetableFreeSlots[0],
            type: 'FREE_PERIOD',
          }
        : null;

    return {
      dayOfWeek,
      preferredStartTime,
      preferredEndTime,
      slots: matchingSlots,
      recommendedSlot,
      confirmedCabinSlots,
      timetableFreeSlots,
      busySlots,
    };
  }

  getStatusLabel(status, slot = null) {
    switch (status) {
      case 'LECTURE':
        return slot?.title ? `Teaching: ${slot.title}` : 'Currently Teaching';
      case 'AVAILABLE_IN_CABIN':
        return 'Available in Cabin';
      case 'FREE':
        return 'Currently Free';
      case 'BUSY':
        return 'Busy / In Meeting';
      case 'ON_LEAVE':
        return 'On Leave Today';
      case 'UNAVAILABLE':
        return 'Unavailable';
      case 'BREAK':
        return 'On Break';
      default:
        return 'Free';
    }
  }
}

export const availabilityService = new AvailabilityService();
