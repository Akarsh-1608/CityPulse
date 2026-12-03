import OpenAI from 'openai';
import { env } from '../config/env.js';
import { openMeteoService } from './openMeteoService.js';
import { overpassService } from './overpassService.js';
import { ApiError } from '../utils/ApiError.js';

let openaiClient = null;

function getOpenAIClient() {
  if (!env.openaiApiKey) return null;
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: env.openaiApiKey });
  }
  return openaiClient;
}

async function gatherCityContext(city) {
  if (!city?.latitude || !city?.longitude) return null;

  const [weather, aqi, places] = await Promise.all([
    openMeteoService
      .getWeatherForecast({
        latitude: city.latitude,
        longitude: city.longitude,
        days: 7,
        pastDays: 0,
      })
      .catch(() => null),
    openMeteoService
      .getAirQuality({
        latitude: city.latitude,
        longitude: city.longitude,
        days: 2,
      })
      .catch(() => null),
    overpassService
      .getNearbyPlaces({
        latitude: city.latitude,
        longitude: city.longitude,
        category: 'tourism',
        radius: 3500,
      })
      .catch(() => []),
  ]);

  const dailySummary = weather?.daily?.time
    ? weather.daily.time.slice(0, 7).map((date, i) => ({
        date,
        weather_code: weather.daily.weather_code?.[i],
        temp_min_c: weather.daily.temperature_2m_min?.[i],
        temp_max_c: weather.daily.temperature_2m_max?.[i],
        rain_prob_pct: weather.daily.precipitation_probability_max?.[i],
        precip_mm: weather.daily.precipitation_sum?.[i],
        uv_max: weather.daily.uv_index_max?.[i],
        wind_max_kmh: weather.daily.wind_speed_10m_max?.[i],
      }))
    : null;

  return {
    city: `${city.name}${city.country ? `, ${city.country}` : ''}`,
    coordinates: { latitude: city.latitude, longitude: city.longitude },
    current_weather: weather?.current || 'Unavailable',
    seven_day_forecast: dailySummary || 'Unavailable',
    air_quality_current: aqi?.current || 'Unavailable',
    nearby_attractions:
      places?.slice(0, 8).map((p) => `${p.name} (${p.categoryLabel})`) || 'Unavailable',
  };
}

export const openaiService = {
  isConfigured() {
    return Boolean(env.openaiApiKey && env.openaiApiKey.trim().length > 0);
  },

  async chat({ message, history = [], city, compareCities = [] }) {
    const client = getOpenAIClient();
    if (!client) {
      throw new ApiError(
        503,
        'OPENAI_API_KEY is not configured on the server. Add your OpenAI API key to .env to use the AI Assistant.'
      );
    }

    const contexts = [];
    if (city) {
      const mainCtx = await gatherCityContext(city);
      if (mainCtx) contexts.push(mainCtx);
    }
    for (const cmp of compareCities.slice(0, 2)) {
      const cmpCtx = await gatherCityContext(cmp);
      if (cmpCtx) contexts.push(cmpCtx);
    }

    const systemPrompt = `You are the CityPulse Smart City Intelligence Assistant.
Answer the user's question concisely and accurately using ONLY the real live CityPulse data provided below.
Rules:
1. Never invent or guess live weather, forecast, or air quality numbers.
2. If a requested metric or city data is "Unavailable" or missing, explicitly say it is unavailable.
3. Reference concrete temperatures (°C), rain probabilities (%), wind speeds, AQI values, and attraction names from the telemetry when answering.
4. Provide practical, actionable recommendations (umbrella, clothing, outdoor suitability, travel tips).

LIVE CITYPULSE TELEMETRY:
${JSON.stringify(contexts, null, 2)}`;

    const formattedHistory = history.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const completion = await client.chat.completions.create({
        model: env.openaiModel,
        temperature: 0.3,
        max_tokens: 650,
        messages: [
          { role: 'system', content: systemPrompt },
          ...formattedHistory,
          { role: 'user', content: message },
        ],
      });

      const reply = completion.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        throw new ApiError(502, 'AI assistant returned an empty response.');
      }

      return reply;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      const status = err.status || err.statusCode;
      if (status === 401) {
        throw new ApiError(401, 'Invalid OPENAI_API_KEY. Please check your key in .env.');
      }
      if (status === 429) {
        throw new ApiError(429, 'OpenAI rate limit or quota exceeded. Check your OpenAI billing/usage.');
      }
      throw new ApiError(status && status >= 400 && status < 500 ? status : 502, err.message || 'OpenAI API request failed.');
    }
  },
};
