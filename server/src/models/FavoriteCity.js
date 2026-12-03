import mongoose from 'mongoose';

const favoriteCitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    country: { type: String, default: '', trim: true },
    countryCode: { type: String, default: '' },
    admin1: { type: String, default: '' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    timezone: { type: String, default: 'auto' },
  },
  { timestamps: true }
);

favoriteCitySchema.index({ userId: 1, latitude: 1, longitude: 1 }, { unique: true });

export const FavoriteCity = mongoose.model('FavoriteCity', favoriteCitySchema);
