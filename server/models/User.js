import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
    },
    role: {
      type: String,
      enum: ['ADMIN', 'FACULTY', 'STUDENT'],
      required: [true, 'Role is required'],
      index: true,
    },
    // Student-specific fields
    srn: {
      type: String,
      uppercase: true,
      trim: true,
      sparse: true,
      index: true,
    },
    department: {
      type: String,
      trim: true,
      default: 'General',
    },
    semester: {
      type: Number,
      min: 1,
      max: 10,
    },
    section: {
      type: String,
      trim: true,
    },
    dob: {
      type: String,
      trim: true,
      default: '',
    },
    academicYear: {
      type: String,
      trim: true,
    },
    // Faculty-specific fields
    facultyId: {
      type: String,
      trim: true,
      sparse: true,
      index: true,
    },
    designation: {
      type: String,
      trim: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Method to verify password (supports bcrypt hash and flexible Student DOB verification)
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!candidatePassword) return false;

  const isMatch = await bcrypt.compare(candidatePassword, this.passwordHash);
  if (isMatch) return true;

  // Student password check against Date of Birth (DOB)
  if (this.role === 'STUDENT' && this.dob) {
    const cleanCandDigits = candidatePassword.replace(/\D/g, '');
    const cleanDobDigits = this.dob.replace(/\D/g, '');
    if (cleanCandDigits && cleanDobDigits && cleanCandDigits === cleanDobDigits) {
      return true;
    }
    if (candidatePassword.trim() === this.dob.trim()) {
      return true;
    }
  }

  return false;
};

// Remove sensitive fields from JSON serialization
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

// Static helper to hash password
userSchema.statics.hashPassword = async function (password) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const User = mongoose.model('User', userSchema);

