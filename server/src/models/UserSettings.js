import mongoose from 'mongoose';

const userSettingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    tempUnit: {
      type: String,
      enum: ['C', 'F'],
      default: 'C',
    },
    unitSystem: {
      type: String,
      enum: ['metric', 'imperial'],
      default: 'metric',
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light',
    },
    emailNotifications: {
      type: Boolean,
      default: false,
    },
    browserNotifications: {
      type: Boolean,
      default: false,
    },
    dailySummary: {
      type: Boolean,
      default: false,
    },
    defaultCity: {
      name: String,
      country: String,
      latitude: Number,
      longitude: Number,
      timezone: String,
    },
  },
  { timestamps: true }
);

export const UserSettings = mongoose.model('UserSettings', userSettingsSchema);
