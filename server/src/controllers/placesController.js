import { nominatimService } from '../services/nominatimService.js';
import { overpassService } from '../services/overpassService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const geocodeLocation = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const results = await nominatimService.geocode(String(q));
  sendSuccess(res, results);
});

export const reverseGeocode = asyncHandler(async (req, res) => {
  const { lat, lon } = req.query;
  const result = await nominatimService.reverseGeocode(Number(lat), Number(lon));
  sendSuccess(res, result);
});

export const getNearbyPlaces = asyncHandler(async (req, res) => {
  const { lat, lon, category = 'all', radius = 2500 } = req.query;
  const places = await overpassService.getNearbyPlaces({
    latitude: Number(lat),
    longitude: Number(lon),
    category: String(category),
    radius: Number(radius) || 2500,
  });
  sendSuccess(res, places);
});
