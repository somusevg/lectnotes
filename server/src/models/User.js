import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
  passwordHash: {
    type: String,
    required: function () { return this.authProvider !== 'google'; },
    select: false,
  },
  googleId: { type: String, unique: true, sparse: true },
  authProvider: { type: String, enum: ['password', 'google'], default: 'password' },
  emailVerified: { type: Boolean, default: false },
  quotaDay: String,
  quotaCount: { type: Number, default: 0 },
}, { timestamps: true });

userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.passwordHash;
    delete ret.googleId;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
