import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    city: {
      name: { type: String, required: true, trim: true },
      country: { type: String, default: '' },
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
    },
    ruleType: {
      type: String,
      enum: ['temp_above', 'rain_prob_above', 'aqi_above', 'heavy_rainfall', 'severe_weather'],
      required: true,
    },
    threshold: {
      type: Number,
      default: 0,
    },
    enabled: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastEvaluatedAt: { type: Date, default: null },
    lastTriggeredAt: { type: Date, default: null },
    lastTriggerSignature: { type: String, default: '' },
  },
  { timestamps: true }
);

alertSchema.index({ userId: 1, enabled: 1 });

export const Alert = mongoose.model('Alert', alertSchema);
