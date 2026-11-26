import mongoose from 'mongoose';

const groupMessageSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyGroup',
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderRole: {
      type: String,
      enum: ['FACULTY', 'ADMIN'],
      required: true,
    },
    messageType: {
      type: String,
      enum: ['TEXT', 'FILE', 'ANNOUNCEMENT'],
      default: 'TEXT',
      required: true,
    },
    text: {
      type: String,
      trim: true,
      default: '',
    },
    attachment: {
      fileId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FileMetadata',
      },
      originalName: String,
      storedName: String,
      mimeType: String,
      fileSize: Number,
      url: String,
    },
  },
  {
    timestamps: true,
  }
);

groupMessageSchema.index({ groupId: 1, createdAt: 1 });

export const GroupMessage = mongoose.model('GroupMessage', groupMessageSchema);

