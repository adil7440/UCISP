import mongoose from 'mongoose';

const facultyScheduleExceptionsSchema = new mongoose.Schema(
  {
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    startTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid start time format (HH:MM)'],
    },
    endTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid end time format (HH:MM)'],
    },
    exceptionType: {
      type: String,
      enum: ['BUSY', 'UNAVAILABLE', 'LEAVE', 'EXTRA_LECTURE', 'SPECIAL_AVAILABILITY'],
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

facultyScheduleExceptionsSchema.index({ facultyId: 1, date: 1 });

export const FacultyScheduleExceptions = mongoose.model(
  'FacultyScheduleExceptions',
  facultyScheduleExceptionsSchema
);

