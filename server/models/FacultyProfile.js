import mongoose from 'mongoose';

const workingHoursSchema = new mongoose.Schema(
  {
    start: { type: String, default: '08:00' }, // HH:MM 24-hr format
    end: { type: String, default: '17:00' },
  },
  { _id: false }
);

const timetableDocumentSchema = new mongoose.Schema(
  {
    originalName: String,
    storedName: String,
    mimeType: String,
    fileSize: Number,
    url: String,
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const quickStatusSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['AVAILABLE_IN_CABIN', 'BUSY', 'UNAVAILABLE', 'ON_LEAVE', 'DEFAULT'],
      default: 'DEFAULT',
    },
    note: { type: String, default: '' },
    expiresAt: { type: Date, default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const facultyProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    facultyId: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    designation: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    cabinNumber: {
      type: String,
      trim: true,
      default: 'Cabin Not Specified',
    },
    officeLocation: {
      type: String,
      trim: true,
      default: 'Faculty Block',
    },
    workingDays: {
      type: [String],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    workingHours: {
      type: workingHoursSchema,
      default: () => ({ start: '08:00', end: '17:00' }),
    },
    timetableDocument: {
      type: timetableDocumentSchema,
      default: null,
    },
    quickStatus: {
      type: quickStatusSchema,
      default: () => ({ status: 'DEFAULT', note: '', expiresAt: null, updatedAt: new Date() }),
    },
    avatar: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

facultyProfileSchema.index({ department: 1, designation: 1 });

export const FacultyProfile = mongoose.model('FacultyProfile', facultyProfileSchema);

