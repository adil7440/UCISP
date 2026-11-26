import mongoose from 'mongoose';

const facultyAvailabilitySchema = new mongoose.Schema(
  {
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dayOfWeek: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    date: {
      type: Date,
      default: null, // Null indicates recurring weekly slot; non-null indicates specific date
    },
    startTime: {
      type: String,
      required: true, // "HH:MM" e.g. "10:00"
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid start time format (HH:MM)'],
    },
    endTime: {
      type: String,
      required: true, // "HH:MM" e.g. "11:00"
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid end time format (HH:MM)'],
    },
    availabilityStatus: {
      type: String,
      enum: ['AVAILABLE_IN_CABIN', 'FREE', 'BUSY', 'UNAVAILABLE', 'ON_LEAVE'],
      default: 'AVAILABLE_IN_CABIN',
      required: true,
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

facultyAvailabilitySchema.index({ facultyId: 1, dayOfWeek: 1 });
facultyAvailabilitySchema.index({ facultyId: 1, date: 1 });

export const FacultyAvailability = mongoose.model('FacultyAvailability', facultyAvailabilitySchema);

