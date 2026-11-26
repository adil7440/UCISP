import mongoose from 'mongoose';

const timetableEntrySchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    startTime: {
      type: String,
      required: true, // "HH:MM" e.g. "08:00"
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid start time format (HH:MM)'],
    },
    endTime: {
      type: String,
      required: true, // "HH:MM" e.g. "09:00"
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid end time format (HH:MM)'],
    },
    subjectName: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
      default: '',
    },
    semester: {
      type: Number,
      min: 1,
      max: 10,
    },
    section: {
      type: String,
      trim: true,
      default: '',
    },
    roomNumber: {
      type: String,
      trim: true,
      default: '',
    },
    activityType: {
      type: String,
      enum: ['LECTURE', 'LAB', 'TUTORIAL', 'MEETING', 'BREAK', 'OTHER'],
      default: 'LECTURE',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: true }
);

const facultyTimetableSchema = new mongoose.Schema(
  {
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    academicYear: {
      type: String,
      default: '2025-2026',
    },
    semester: {
      type: String,
      default: 'Odd Semester',
    },
    effectiveFrom: {
      type: Date,
      default: Date.now,
    },
    effectiveTo: {
      type: Date,
    },
    entries: [timetableEntrySchema],
  },
  {
    timestamps: true,
  }
);

export const FacultyTimetable = mongoose.model('FacultyTimetable', facultyTimetableSchema);

