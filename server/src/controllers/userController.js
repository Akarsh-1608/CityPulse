import { User } from '../models/User.js';
import { UserSettings } from '../models/UserSettings.js';
import { FavoriteCity } from '../models/FavoriteCity.js';
import { SavedPlace } from '../models/SavedPlace.js';
import { SearchHistory } from '../models/SearchHistory.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name.trim();
  if (bio !== undefined) updates.bio = bio.trim();

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });
  sendSuccess(res, user, 'Profile updated');
});

export const getSettings = asyncHandler(async (req, res) => {
  let settings = await UserSettings.findOne({ userId: req.user._id });
  if (!settings) {
    settings = await UserSettings.create({ userId: req.user._id });
  }
  sendSuccess(res, settings);
});

export const updateSettings = asyncHandler(async (req, res) => {
  const allowed = [
    'tempUnit',
    'unitSystem',
    'theme',
    'emailNotifications',
    'browserNotifications',
    'dailySummary',
    'defaultCity',
  ];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const settings = await UserSettings.findOneAndUpdate(
    { userId: req.user._id },
    { $set: updates },
    { new: true, upsert: true, runValidators: true }
  );
  sendSuccess(res, settings, 'Settings updated');
});

export const getFavorites = asyncHandler(async (req, res) => {
  const items = await FavoriteCity.find({ userId: req.user._id }).sort({ createdAt: -1 });
  sendSuccess(res, items);
});

export const addFavorite = asyncHandler(async (req, res) => {
  const { name, country, countryCode, admin1, latitude, longitude, timezone } = req.body;
  const existing = await FavoriteCity.findOne({
    userId: req.user._id,
    latitude: Number(latitude),
    longitude: Number(longitude),
  });
  if (existing) {
    return sendSuccess(res, existing, 'Already in favorites');
  }

  const created = await FavoriteCity.create({
    userId: req.user._id,
    name,
    country,
    countryCode,
    admin1,
    latitude: Number(latitude),
    longitude: Number(longitude),
    timezone,
  });
  return sendSuccess(res, created, 'Added to favorites', 201);
});

export const removeFavorite = asyncHandler(async (req, res) => {
  const deleted = await FavoriteCity.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) throw new ApiError(404, 'Favorite city not found');
  sendSuccess(res, { id: req.params.id }, 'Removed from favorites');
});

export const getSavedPlaces = asyncHandler(async (req, res) => {
  const places = await SavedPlace.find({ userId: req.user._id }).sort({ createdAt: -1 });
  sendSuccess(res, places);
});

export const addSavedPlace = asyncHandler(async (req, res) => {
  const { name, category, address, cityName, latitude, longitude } = req.body;
  const created = await SavedPlace.create({
    userId: req.user._id,
    name,
    category,
    address,
    cityName,
    latitude: Number(latitude),
    longitude: Number(longitude),
  });
  sendSuccess(res, created, 'Place saved', 201);
});

export const removeSavedPlace = asyncHandler(async (req, res) => {
  const deleted = await SavedPlace.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) throw new ApiError(404, 'Saved place not found');
  sendSuccess(res, { id: req.params.id }, 'Saved place removed');
});

export const getSearchHistory = asyncHandler(async (req, res) => {
  const history = await SearchHistory.find({ userId: req.user._id })
    .sort({ searchedAt: -1 })
    .limit(30);
  sendSuccess(res, history);
});

export const recordSearchHistory = asyncHandler(async (req, res) => {
  const { name, country, countryCode, admin1, latitude, longitude, timezone } = req.body;

  // Deduplicate identical city name+country for cleaner history
  await SearchHistory.deleteMany({
    userId: req.user._id,
    name,
    country: country || '',
  });

  const entry = await SearchHistory.create({
    userId: req.user._id,
    name,
    country: country || '',
    countryCode: countryCode || '',
    admin1: admin1 || '',
    latitude: Number(latitude),
    longitude: Number(longitude),
    timezone: timezone || 'auto',
    searchedAt: new Date(),
  });
  sendSuccess(res, entry, 'Search recorded', 201);
});

export const deleteSearchHistoryItem = asyncHandler(async (req, res) => {
  const deleted = await SearchHistory.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) throw new ApiError(404, 'History item not found');
  sendSuccess(res, { id: req.params.id }, 'History item deleted');
});

export const clearSearchHistory = asyncHandler(async (req, res) => {
  await SearchHistory.deleteMany({ userId: req.user._id });
  sendSuccess(res, { cleared: true }, 'Search history cleared');
});
