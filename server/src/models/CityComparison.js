import mongoose from 'mongoose';

const comparedCitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    country: { type: String, default: '' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    timezone: { type: String, default: 'auto' },
  },
  { _id: false }
);

const cityComparisonSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    cities: {
      type: [comparedCitySchema],
      validate: [
        (v) => Array.isArray(v) && v.length >= 2 && v.length <= 5,
        'Comparisons must include 2 to 5 cities',
      ],
    },
  },
  { timestamps: true }
);

export const CityComparison = mongoose.model('CityComparison', cityComparisonSchema);
