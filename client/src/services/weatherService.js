import axios from 'axios';
import { apiClient } from './apiClient';

const OPEN_METEO_FORECAST = 'https://api.open-meteo.com/v1/forecast';
const OPEN_METEO_AQI = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const OPEN_METEO_GEO = 'https://geocoding-api.open-meteo.com/v1/search';

export const weatherService = {
  async searchCities(query, { count = 8, signal } = {}) {
    if (!query || query.trim().length < 2) return [];
    try {
      const res = await apiClient.get('/weather/search', {
        params: { q: query.trim(), count },
        signal,
      });
      return res.data.data || [];
    } catch (err) {
      if (axios.isCancel(err) || err.name === 'CanceledError') throw err;
      // Fallback to Open-Meteo Geocoding API if backend is unavailable
      if (!err.status) {
        const direct = await axios.get(OPEN_METEO_GEO, {
          params: { name: query.trim(), count, language: 'en', format: 'json' },
          timeout: 10000,
          signal,
        });
        return (direct.data?.results || []).map((r) => ({
          id: r.id,
          name: r.name,
          country: r.country || '',
          countryCode: r.country_code || '',
          admin1: r.admin1 || '',
          latitude: r.latitude,
          longitude: r.longitude,
          timezone: r.timezone || 'auto',
          population: r.population || null,
        }));
      }
      throw err;
    }
  },

  async getWeather({ latitude, longitude, days = 14, pastDays = 5, signal } = {}) {
    try {
      const res = await apiClient.get('/weather/forecast', {
        params: { lat: latitude, lon: longitude, days, pastDays },
        signal,
      });
      return res.data.data;
    } catch (err) {
      if (axios.isCancel(err) || err.name === 'CanceledError') throw err;
      if (!err.status) {
        const direct = await axios.get(OPEN_METEO_FORECAST, {
          params: {
            latitude,
            longitude,
            timezone: 'auto',
            forecast_days: days,
            past_days: pastDays,
            current: [
              'temperature_2m',
              'relative_humidity_2m',
              'apparent_temperature',
              'is_day',
              'precipitation',
              'rain',
              'weather_code',
              'cloud_cover',
              'pressure_msl',
              'surface_pressure',
              'wind_speed_10m',
              'wind_direction_10m',
              'wind_gusts_10m',
            ].join(','),
            hourly: [
              'temperature_2m',
              'relative_humidity_2m',
              'apparent_temperature',
              'precipitation_probability',
              'precipitation',
              'weather_code',
              'visibility',
              'wind_speed_10m',
              'uv_index',
            ].join(','),
            daily: [
              'weather_code',
              'temperature_2m_max',
              'temperature_2m_min',
              'apparent_temperature_max',
              'apparent_temperature_min',
              'sunrise',
              'sunset',
              'uv_index_max',
              'precipitation_sum',
              'precipitation_probability_max',
              'wind_speed_10m_max',
            ].join(','),
          },
          timeout: 12000,
          signal,
        });
        return {
          ...direct.data,
          fetchedAt: new Date().toISOString(),
          source: 'open-meteo-direct',
        };
      }
      throw err;
    }
  },

  async getAirQuality({ latitude, longitude, days = 5, signal } = {}) {
    try {
      const res = await apiClient.get('/air-quality', {
        params: { lat: latitude, lon: longitude, days },
        signal,
      });
      return res.data.data;
    } catch (err) {
      if (axios.isCancel(err) || err.name === 'CanceledError') throw err;
      if (!err.status) {
        const direct = await axios.get(OPEN_METEO_AQI, {
          params: {
            latitude,
            longitude,
            timezone: 'auto',
            forecast_days: days,
            current: [
              'us_aqi',
              'european_aqi',
              'pm10',
              'pm2_5',
              'carbon_monoxide',
              'nitrogen_dioxide',
              'sulphur_dioxide',
              'ozone',
              'uv_index',
              'dust',
            ].join(','),
            hourly: [
              'us_aqi',
              'european_aqi',
              'pm10',
              'pm2_5',
              'ozone',
              'nitrogen_dioxide',
              'sulphur_dioxide',
              'carbon_monoxide',
              'uv_index',
            ].join(','),
          },
          timeout: 12000,
          signal,
        });
        return {
          ...direct.data,
          fetchedAt: new Date().toISOString(),
          source: 'open-meteo-direct',
        };
      }
      throw err;
    }
  },
};
