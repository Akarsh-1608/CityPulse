import { openMeteoService } from '../services/openMeteoService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getHistoricalAnalytics = asyncHandler(async (req, res) => {
  const { lat, lon, startDate, endDate } = req.query;
  const data = await openMeteoService.getHistoricalClimate({
    latitude: Number(lat),
    longitude: Number(lon),
    startDate: String(startDate),
    endDate: String(endDate),
  });
  sendSuccess(res, data);
});
