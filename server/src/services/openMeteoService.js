import { requestWithRetry } from './httpClient.js';
import { cacheService } from './cacheService.js';
import { ApiError } from '../utils/ApiError.js';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const AQI_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';

function roundCoord(n) {
  return Number(n).toFixed(3);
}

function getSeasonLabel(monthStr) {
  const m = Number(monthStr.split('-')[1]);
  if ([12, 1, 2].includes(m)) return 'Winter (DJF)';
  if ([3, 4, 5].includes(m)) return 'Spring (MAM)';
  if ([6, 7, 8].includes(m)) return 'Summer (JJA)';
  return 'Autumn (SON)';
}

export const openMeteoService = {
  async searchCities(query, count = 8) {
    const clean = query.trim().toLowerCase();
    const key = `geo:search:${clean}:${count}`;

    const { value } = await cacheService.getOrSet(key, 6 * 3600, async () => {
      const data = await requestWithRetry({
        method: 'GET',
        url: GEO_URL,
        params: { name: query.trim(), count, language: 'en', format: 'json' },
      });

      if (!data || typeof data !== 'object') {
        throw new ApiError(502, 'Invalid response from geocoding service');
      }

      return (data.results || []).map((r) => ({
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
    });

    return value;
  },

  async getWeatherForecast({ latitude, longitude, days = 14, pastDays = 5 }) {
    const key = `weather:fc:${roundCoord(latitude)}:${roundCoord(longitude)}:${days}:${pastDays}`;

    const { value } = await cacheService.getOrSet(key, 600, async () => {
      const data = await requestWithRetry({
        method: 'GET',
        url: FORECAST_URL,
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
      });

      if (!data?.current || !data?.daily) {
        throw new ApiError(502, 'Incomplete weather data received from Open-Meteo');
      }

      return {
        ...data,
        fetchedAt: new Date().toISOString(),
        source: 'open-meteo',
      };
    });

    return value;
  },

  async getAirQuality({ latitude, longitude, days = 5 }) {
    const key = `aqi:fc:${roundCoord(latitude)}:${roundCoord(longitude)}:${days}`;

    const { value } = await cacheService.getOrSet(key, 900, async () => {
      const data = await requestWithRetry({
        method: 'GET',
        url: AQI_URL,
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
      });

      if (!data?.current) {
        throw new ApiError(502, 'Incomplete air quality data received from Open-Meteo');
      }

      return {
        ...data,
        fetchedAt: new Date().toISOString(),
        source: 'open-meteo-aqi',
      };
    });

    return value;
  },

  async getHistoricalClimate({ latitude, longitude, startDate, endDate }) {
    const key = `history:${roundCoord(latitude)}:${roundCoord(longitude)}:${startDate}:${endDate}`;

    const { value } = await cacheService.getOrSet(key, 6 * 3600, async () => {
      const data = await requestWithRetry({
        method: 'GET',
        url: ARCHIVE_URL,
        params: {
          latitude,
          longitude,
          start_date: startDate,
          end_date: endDate,
          timezone: 'auto',
          daily: [
            'temperature_2m_max',
            'temperature_2m_min',
            'temperature_2m_mean',
            'precipitation_sum',
            'relative_humidity_2m_mean',
            'wind_speed_10m_max',
          ].join(','),
        },
      });

      const daily = data?.daily;
      if (!daily?.time?.length) {
        throw new ApiError(404, 'No historical climate records available for the selected range.');
      }

      const dailyRows = daily.time.map((date, i) => ({
        date,
        tempMean: daily.temperature_2m_mean?.[i] ?? null,
        tempMax: daily.temperature_2m_max?.[i] ?? null,
        tempMin: daily.temperature_2m_min?.[i] ?? null,
        precip: daily.precipitation_sum?.[i] ?? 0,
        humidity: daily.relative_humidity_2m_mean?.[i] ?? null,
        windMax: daily.wind_speed_10m_max?.[i] ?? null,
      }));

      const validTemps = dailyRows.map((r) => r.tempMean).filter((v) => v !== null);
      const validMax = dailyRows.map((r) => r.tempMax).filter((v) => v !== null);
      const validMin = dailyRows.map((r) => r.tempMin).filter((v) => v !== null);
      const validHum = dailyRows.map((r) => r.humidity).filter((v) => v !== null);

      const avgTemp = validTemps.length
        ? validTemps.reduce((a, b) => a + b, 0) / validTemps.length
        : null;
      const totalPrecip = dailyRows.reduce((acc, r) => acc + (r.precip || 0), 0);
      const avgHumidity = validHum.length
        ? validHum.reduce((a, b) => a + b, 0) / validHum.length
        : null;

      // Monthly aggregation
      const monthBuckets = new Map();
      const seasonBuckets = new Map();
      for (const r of dailyRows) {
        const month = r.date.slice(0, 7);
        if (!monthBuckets.has(month)) monthBuckets.set(month, []);
        monthBuckets.get(month).push(r);

        const season = getSeasonLabel(month);
        if (!seasonBuckets.has(season)) seasonBuckets.set(season, []);
        seasonBuckets.get(season).push(r);
      }

      const monthlyStats = Array.from(monthBuckets.entries()).map(([month, rows]) => {
        const temps = rows.map((x) => x.tempMean).filter((v) => v !== null);
        const mins = rows.map((x) => x.tempMin).filter((v) => v !== null);
        const maxs = rows.map((x) => x.tempMax).filter((v) => v !== null);
        const hums = rows.map((x) => x.humidity).filter((v) => v !== null);
        return {
          month,
          avgTemp: temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null,
          minTemp: mins.length ? Math.min(...mins) : null,
          maxTemp: maxs.length ? Math.max(...maxs) : null,
          totalPrecip: rows.reduce((a, b) => a + (b.precip || 0), 0),
          avgHumidity: hums.length ? hums.reduce((a, b) => a + b, 0) / hums.length : null,
        };
      });

      const seasonalStats = Array.from(seasonBuckets.entries()).map(([season, rows]) => {
        const temps = rows.map((x) => x.tempMean).filter((v) => v !== null);
        return {
          season,
          avgTemp: temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null,
          totalPrecip: rows.reduce((a, b) => a + (b.precip || 0), 0),
        };
      });

      // Anomaly detection: temperature > 2 std dev from mean, or daily rainfall >= 35mm
      const anomalies = [];
      if (avgTemp !== null && validTemps.length >= 14) {
        const variance =
          validTemps.reduce((acc, t) => acc + (t - avgTemp) ** 2, 0) / validTemps.length;
        const stdDev = Math.sqrt(variance);

        for (const r of dailyRows) {
          if (r.tempMean !== null && stdDev > 0.5 && Math.abs(r.tempMean - avgTemp) > 2 * stdDev) {
            const warm = r.tempMean > avgTemp;
            anomalies.push({
              date: r.date,
              type: warm ? 'Heat Anomaly' : 'Cold Anomaly',
              detail: `Mean ${r.tempMean.toFixed(1)}°C vs period avg ${avgTemp.toFixed(1)}°C`,
            });
          }
          if (r.precip >= 35) {
            anomalies.push({
              date: r.date,
              type: 'Heavy Rainfall',
              detail: `${r.precip.toFixed(1)} mm recorded in 24 hours`,
            });
          }
        }
      }

      return {
        startDate,
        endDate,
        summary: {
          avgTemp,
          maxTemp: validMax.length ? Math.max(...validMax) : null,
          minTemp: validMin.length ? Math.min(...validMin) : null,
          totalPrecip,
          avgHumidity,
        },
        monthlyStats,
        seasonalStats,
        anomalies,
        dailyRows,
        source: 'open-meteo-archive',
      };
    });

    return value;
  },
};
