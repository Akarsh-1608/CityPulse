import mongoose from 'mongoose';

const savedPlaceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'other', trim: true },
    address: { type: String, default: '' },
    cityName: { type: String, default: '' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  { timestamps: true }
);

savedPlaceSchema.index({ userId: 1, createdAt: -1 });

export const SavedPlace = mongoose.model('SavedPlace', savedPlaceSchema);
