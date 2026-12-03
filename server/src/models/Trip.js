import mongoose from 'mongoose';

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    country: { type: String, default: '' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    notes: { type: String, default: '', maxlength: 1000 },
    destinations: {
      type: [destinationSchema],
      validate: [(v) => Array.isArray(v) && v.length > 0, 'At least one destination is required'],
    },
  },
  { timestamps: true }
);

tripSchema.index({ userId: 1, startDate: 1 });

export const Trip = mongoose.model('Trip', tripSchema);
