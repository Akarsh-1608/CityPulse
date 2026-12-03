import { openMeteoService } from '../services/openMeteoService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getAirQuality = asyncHandler(async (req, res) => {
  const { lat, lon, days = 5 } = req.query;
  const data = await openMeteoService.getAirQuality({
    latitude: Number(lat),
    longitude: Number(lon),
    days: Math.min(Number(days) || 5, 7),
  });
  sendSuccess(res, data);
});
