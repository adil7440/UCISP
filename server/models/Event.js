import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: 200,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'Technical',
        'Cultural',
        'Sports',
        'Hackathon',
        'Workshop',
        'Seminar',
        'Fest',
        'Academic',
        'Other',
      ],
      default: 'Technical',
      index: true,
    },
    eventType: {
      type: String,
      enum: ['Open to All', 'Registration Required', 'Team Event', 'Competition', 'Invitation Only'],
      default: 'Open to All',
    },
    bannerImage: {
      type: String,
      default: '',
    },
    date: {
      type: String,
      required: [true, 'Event start date (YYYY-MM-DD) is required'],
      index: true,
    },
    endDate: {
      type: String,
      default: '',
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
    },
    endTime: {
      type: String,
      default: '',
    },
    venue: {
      type: String,
      required: [true, 'Venue / Location is required'],
      trim: true,
    },
    organizer: {
      type: String,
      default: 'Student Activity Council & Department',
      trim: true,
    },
    // Which semester students this event is tailored / displayed for
    targetSemesters: {
      type: [Number],
      default: [1, 2, 3, 4, 5, 6, 7, 8],
    },
    isAllSemesters: {
      type: Boolean,
      default: true,
      index: true,
    },
    targetDepartments: {
      type: [String],
      default: ['All'],
    },
    registrationUrl: {
      type: String,
      default: '',
      trim: true,
    },
    registrationDeadline: {
      type: String,
      default: '',
    },
    contactEmail: {
      type: String,
      default: '',
      trim: true,
    },
    contactPhone: {
      type: String,
      default: '',
      trim: true,
    },
    chiefGuest: {
      type: String,
      default: '',
      trim: true,
    },
    prizes: {
      type: String,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ date: 1, startTime: 1 });
eventSchema.index({ category: 1, date: 1 });

export const Event = mongoose.model('Event', eventSchema);

