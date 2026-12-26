const mongoose = require('mongoose');

/**
 * Collection 1 of 2: `users`
 * Stores registered account credentials and basic display profile.
 * Note: Per assignment rules, only `users` and `posts` collections are used.
 */
const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, numbers, dots, underscores, and hyphens'],
    },
    usernameLower: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      select: false,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [120, 'Email cannot exceed 120 characters'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: [160, 'Bio cannot exceed 160 characters'],
    },
  },
  {
    collection: 'users',
    timestamps: true,
    versionKey: false,
  }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    username: this.username,
    email: this.email,
    bio: this.bio || '',
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
