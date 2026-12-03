import { CityComparison } from '../models/CityComparison.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const listComparisons = asyncHandler(async (req, res) => {
  const items = await CityComparison.find({ userId: req.user._id }).sort({ createdAt: -1 });
  sendSuccess(res, items);
});

export const saveComparison = asyncHandler(async (req, res) => {
  const { name, cities } = req.body;
  const created = await CityComparison.create({
    userId: req.user._id,
    name,
    cities,
  });
  sendSuccess(res, created, 'Comparison saved', 201);
});

export const deleteComparison = asyncHandler(async (req, res) => {
  const deleted = await CityComparison.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) throw new ApiError(404, 'Saved comparison not found');
  sendSuccess(res, { id: req.params.id }, 'Comparison deleted');
});
