import mongoose from 'mongoose';

const taskJobSchema = new mongoose.Schema(
  {
    jobId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      index: true,
    },
    priority: {
      type: Number,
      default: 2, // 1: High, 2: Normal, 3: Low
      index: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    scheduledAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    claimedAt: {
      type: Date,
    },
    claimedBy: {
      type: String,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    maxRetries: {
      type: Number,
      default: 3,
    },
    executionTimeMs: {
      type: Number,
      default: 0,
    },
    error: {
      type: String,
      default: null,
    },
    result: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for atomic task claiming: pending, sorted by priority (ascending) and scheduledAt (ascending)
taskJobSchema.index({ status: 1, priority: 1, scheduledAt: 1 });

export const TaskJob = mongoose.model('TaskJob', taskJobSchema);

