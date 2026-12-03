import { apiClient } from './apiClient';

export const analyticsService = {
  async getHistorical({ latitude, longitude, startDate, endDate, signal }) {
    const res = await apiClient.get('/analytics/history', {
      params: { lat: latitude, lon: longitude, startDate, endDate },
      signal,
    });
    return res.data.data;
  },
};
