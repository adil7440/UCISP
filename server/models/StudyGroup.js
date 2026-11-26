import mongoose from 'mongoose';

export const generateGroupCode = (dept = 'CS', sem = 5, sec = 'A') => {
  const words = (dept || 'CS').split(/[\s&]+/);
  let d = words.map(w => w[0]).join('').substring(0, 3).toUpperCase();
  if (d.length < 2) d = (dept || 'CSE').substring(0, 3).toUpperCase();
  const s = sem || '5';
  const sc = (sec || 'A').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'A';
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `GRP-${d}${s}${sc}-${rand}`;
};

const studyGroupSchema = new mongoose.Schema(
  {
    groupCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    groupName: {
      type: String,
      required: [true, 'Group name is required'],
      trim: true,
      maxlength: 120,
    },
    subjectName: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      maxlength: 120,
      index: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      index: true,
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: 1,
      max: 10,
      index: true,
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
      trim: true,
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    groupImage: {
      type: String,
      default: '',
    },
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    lastMessageSnippet: {
      type: String,
      default: 'Group created',
    },
    lastMessageType: {
      type: String,
      enum: ['TEXT', 'FILE', 'ANNOUNCEMENT', 'SYSTEM'],
      default: 'SYSTEM',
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

studyGroupSchema.index({ facultyId: 1, lastActivityAt: -1 });
studyGroupSchema.index({ department: 1, semester: 1 });

studyGroupSchema.pre('save', function (next) {
  if (!this.groupCode) {
    this.groupCode = generateGroupCode(this.department, this.semester, this.section);
  }
  next();
});

export const StudyGroup = mongoose.model('StudyGroup', studyGroupSchema);

