import { openMeteoService } from '../services/openMeteoService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const searchCities = asyncHandler(async (req, res) => {
  const { q, count = 8 } = req.query;
  const results = await openMeteoService.searchCities(String(q), Number(count));
  sendSuccess(res, results);
});

export const getForecast = asyncHandler(async (req, res) => {
  const { lat, lon, days = 14, pastDays = 5 } = req.query;
  const data = await openMeteoService.getWeatherForecast({
    latitude: Number(lat),
    longitude: Number(lon),
    days: Math.min(Number(days) || 14, 16),
    pastDays: Math.min(Number(pastDays) || 0, 10),
  });
  sendSuccess(res, data);
});
