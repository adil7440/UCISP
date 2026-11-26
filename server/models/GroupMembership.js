import mongoose from 'mongoose';

const groupMembershipSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyGroup',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    lastReadAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Mandatory compound unique index to prevent duplicate group memberships
groupMembershipSchema.index({ groupId: 1, studentId: 1 }, { unique: true });
groupMembershipSchema.index({ studentId: 1, isActive: 1 });

export const GroupMembership = mongoose.model('GroupMembership', groupMembershipSchema);

