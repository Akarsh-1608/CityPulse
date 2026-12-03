import { Trip } from '../models/Trip.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const listTrips = asyncHandler(async (req, res) => {
  const trips = await Trip.find({ userId: req.user._id }).sort({ startDate: 1 });
  sendSuccess(res, trips);
});

export const createTrip = asyncHandler(async (req, res) => {
  const { title, startDate, endDate, notes, destinations } = req.body;
  const trip = await Trip.create({
    userId: req.user._id,
    title,
    startDate,
    endDate,
    notes: notes || '',
    destinations,
  });
  sendSuccess(res, trip, 'Itinerary created', 201);
});

export const updateTrip = asyncHandler(async (req, res) => {
  const { title, startDate, endDate, notes, destinations } = req.body;
  const trip = await Trip.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    {
      $set: {
        ...(title !== undefined ? { title } : {}),
        ...(startDate !== undefined ? { startDate } : {}),
        ...(endDate !== undefined ? { endDate } : {}),
        ...(notes !== undefined ? { notes } : {}),
        ...(destinations !== undefined ? { destinations } : {}),
      },
    },
    { new: true, runValidators: true }
  );
  if (!trip) throw new ApiError(404, 'Trip itinerary not found');
  sendSuccess(res, trip, 'Itinerary updated');
});

export const deleteTrip = asyncHandler(async (req, res) => {
  const deleted = await Trip.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!deleted) throw new ApiError(404, 'Trip itinerary not found');
  sendSuccess(res, { id: req.params.id }, 'Itinerary deleted');
});
