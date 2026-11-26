import mongoose from 'mongoose';

const fileMetadataSchema = new mongoose.Schema(
  {
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    storedName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    storagePath: {
      type: String,
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyGroup',
    },
    messageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GroupMessage',
    },
  },
  {
    timestamps: true,
  }
);

fileMetadataSchema.index({ groupId: 1, uploadedAt: -1 });

export const FileMetadata = mongoose.model('FileMetadata', fileMetadataSchema);

