import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    alertId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Alert',
      default: null,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    cityName: { type: String, default: '' },
    deliveryChannel: {
      type: String,
      enum: ['in-app', 'email', 'both'],
      default: 'in-app',
    },
    deliveryStatus: {
      type: String,
      enum: ['delivered', 'failed', 'pending'],
      default: 'delivered',
    },
    read: { type: Boolean, default: false, index: true },
    dedupeKey: { type: String, default: '', index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
