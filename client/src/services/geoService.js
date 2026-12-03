import { apiClient } from './apiClient';

export const geoService = {
  async reverseGeocode({ latitude, longitude, signal }) {
    const res = await apiClient.get('/places/reverse', {
      params: { lat: latitude, lon: longitude },
      signal,
    });
    return res.data.data;
  },

  async searchLocation({ query, signal }) {
    const res = await apiClient.get('/places/geocode', {
      params: { q: query },
      signal,
    });
    return res.data.data || [];
  },

  async getNearbyPlaces({ latitude, longitude, category = 'all', radius = 3000, signal }) {
    const res = await apiClient.get('/places/nearby', {
      params: { lat: latitude, lon: longitude, category, radius },
      signal,
    });
    return res.data.data || [];
  },
};
