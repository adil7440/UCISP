import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    url: { type: String, required: true },
    storagePath: { type: String, required: true },
  },
  { _id: true }
);

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Notice title is required'],
      trim: true,
      maxlength: 250,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Notice description is required'],
    },
    category: {
      type: String,
      enum: [
        'General Notices',
        'Examination Notices',
        'Academic Notices',
        'Department Notices',
        'Events and Activities',
        'Holiday Announcements',
        'Important Circulars',
      ],
      required: [true, 'Category is required'],
      index: true,
    },
    department: {
      type: String,
      trim: true,
      default: 'All',
      index: true,
    },
    priority: {
      type: String,
      enum: ['Normal', 'Medium Priority', 'High Priority'],
      default: 'Normal',
      index: true,
    },
    attachments: [attachmentSchema],
    isPinned: {
      type: Boolean,
      default: false,
      index: true,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expiresAt: {
      type: Date,
      index: true,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'EXPIRED', 'ARCHIVED'],
      default: 'PUBLISHED',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for optimal queries (e.g. pinned + priority + published date)
noticeSchema.index({ status: 1, isPinned: -1, publishedAt: -1 });
noticeSchema.index({ category: 1, status: 1 });
noticeSchema.index({ department: 1, status: 1 });

export const Notice = mongoose.model('Notice', noticeSchema);

