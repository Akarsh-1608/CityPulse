import mongoose from 'mongoose';

const searchHistorySchema = new mongoose.Schema(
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
    searchedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

searchHistorySchema.index({ userId: 1, searchedAt: -1 });

export const SearchHistory = mongoose.model('SearchHistory', searchHistorySchema);
