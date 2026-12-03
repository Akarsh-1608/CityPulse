import { env } from '../config/env.js';
import { requestWithRetry } from './httpClient.js';
import { cacheService } from './cacheService.js';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';

export const nominatimService = {
  async geocode(query) {
    const clean = query.trim().toLowerCase();
    const key = `nominatim:search:${clean}`;

    const { value } = await cacheService.getOrSet(key, 24 * 3600, async () => {
      const results = await requestWithRetry({
        method: 'GET',
        url: `${NOMINATIM_BASE}/search`,
        headers: {
          'User-Agent': env.nominatimUserAgent,
          Accept: 'application/json',
        },
        params: {
          q: query.trim(),
          format: 'jsonv2',
          addressdetails: 1,
          limit: 6,
        },
      });

      return (Array.isArray(results) ? results : []).map((r) => ({
        id: r.place_id,
        name:
          r.name ||
          r.address?.city ||
          r.address?.town ||
          r.address?.village ||
          r.display_name?.split(',')[0],
        displayName: r.display_name,
        country: r.address?.country || '',
        latitude: Number(r.lat),
        longitude: Number(r.lon),
      }));
    });

    return value;
  },

  async reverseGeocode(latitude, longitude) {
    const key = `nominatim:rev:${Number(latitude).toFixed(3)}:${Number(longitude).toFixed(3)}`;

    const { value } = await cacheService.getOrSet(key, 24 * 3600, async () => {
      const r = await requestWithRetry({
        method: 'GET',
        url: `${NOMINATIM_BASE}/reverse`,
        headers: {
          'User-Agent': env.nominatimUserAgent,
          Accept: 'application/json',
        },
        params: {
          lat: latitude,
          lon: longitude,
          format: 'jsonv2',
          addressdetails: 1,
        },
      });

      return {
        name: r.name || r.address?.city || r.address?.town || r.address?.suburb || 'Selected Location',
        city: r.address?.city || r.address?.town || r.address?.village || r.address?.county || '',
        country: r.address?.country || '',
        displayName: r.display_name || '',
        latitude: Number(latitude),
        longitude: Number(longitude),
      };
    });

    return value;
  },
};
