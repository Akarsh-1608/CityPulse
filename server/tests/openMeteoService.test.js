import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { openMeteoService } from '../src/services/openMeteoService.js';
import { cacheService } from '../src/services/cacheService.js';

vi.mock('axios');

describe('openMeteoService', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await cacheService.delByPrefix('geo:');
    await cacheService.delByPrefix('weather:');
    await cacheService.delByPrefix('aqi:');
  });

  it('normalizes city geocoding results and caches repeated queries', async () => {
    axios.mockResolvedValueOnce({
      data: {
        results: [
          {
            id: 2643743,
            name: 'London',
            country: 'United Kingdom',
            country_code: 'GB',
            admin1: 'England',
            latitude: 51.50853,
            longitude: -0.12574,
            timezone: 'Europe/London',
            population: 8961989,
          },
        ],
      },
    });

    const first = await openMeteoService.searchCities('London', 5);
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({
      name: 'London',
      country: 'United Kingdom',
      countryCode: 'GB',
      latitude: 51.50853,
    });

    // Second identical call should hit cache without calling axios again
    const second = await openMeteoService.searchCities('London', 5);
    expect(second).toHaveLength(1);
    expect(axios).toHaveBeenCalledTimes(1);
  });

  it('rejects incomplete forecast responses from upstream', async () => {
    axios.mockResolvedValueOnce({ data: {} });

    await expect(
      openMeteoService.getWeatherForecast({ latitude: 10, longitude: 20, days: 7, pastDays: 0 })
    ).rejects.toThrow('Incomplete weather data');
  });
});
