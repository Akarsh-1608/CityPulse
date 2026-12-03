/**
 * WMO Weather interpretation codes (WW) used by Open-Meteo
 * https://open-meteo.com/en/docs
 */
export const WMO_CODES = {
  0: { label: 'Clear sky', short: 'Clear', icon: 'sun', category: 'clear' },
  1: { label: 'Mainly clear', short: 'Mostly clear', icon: 'sun-cloud', category: 'clear' },
  2: { label: 'Partly cloudy', short: 'Partly cloudy', icon: 'cloud-sun', category: 'cloudy' },
  3: { label: 'Overcast', short: 'Overcast', icon: 'cloud', category: 'cloudy' },
  45: { label: 'Fog', short: 'Fog', icon: 'fog', category: 'fog' },
  48: { label: 'Depositing rime fog', short: 'Rime fog', icon: 'fog', category: 'fog' },
  51: { label: 'Light drizzle', short: 'Lt drizzle', icon: 'drizzle', category: 'rain' },
  53: { label: 'Moderate drizzle', short: 'Drizzle', icon: 'drizzle', category: 'rain' },
  55: { label: 'Dense drizzle', short: 'Hvy drizzle', icon: 'drizzle', category: 'rain' },
  56: { label: 'Light freezing drizzle', short: 'Frz drizzle', icon: 'sleet', category: 'snow' },
  57: { label: 'Dense freezing drizzle', short: 'Frz drizzle', icon: 'sleet', category: 'snow' },
  61: { label: 'Slight rain', short: 'Light rain', icon: 'rain', category: 'rain' },
  63: { label: 'Moderate rain', short: 'Rain', icon: 'rain', category: 'rain' },
  65: { label: 'Heavy rain', short: 'Heavy rain', icon: 'rain-heavy', category: 'rain' },
  66: { label: 'Light freezing rain', short: 'Frz rain', icon: 'sleet', category: 'snow' },
  67: { label: 'Heavy freezing rain', short: 'Frz rain', icon: 'sleet', category: 'snow' },
  71: { label: 'Slight snow fall', short: 'Light snow', icon: 'snow', category: 'snow' },
  73: { label: 'Moderate snow fall', short: 'Snow', icon: 'snow', category: 'snow' },
  75: { label: 'Heavy snow fall', short: 'Heavy snow', icon: 'snow', category: 'snow' },
  77: { label: 'Snow grains', short: 'Snow grains', icon: 'snow', category: 'snow' },
  80: { label: 'Slight rain showers', short: 'Showers', icon: 'rain', category: 'rain' },
  81: { label: 'Moderate rain showers', short: 'Showers', icon: 'rain', category: 'rain' },
  82: { label: 'Violent rain showers', short: 'Heavy showers', icon: 'rain-heavy', category: 'rain' },
  85: { label: 'Slight snow showers', short: 'Snow showers', icon: 'snow', category: 'snow' },
  86: { label: 'Heavy snow showers', short: 'Hvy snow shwr', icon: 'snow', category: 'snow' },
  95: { label: 'Thunderstorm', short: 'Thunderstorm', icon: 'storm', category: 'storm' },
  96: { label: 'Thunderstorm with slight hail', short: 'T-storm hail', icon: 'storm', category: 'storm' },
  99: { label: 'Thunderstorm with heavy hail', short: 'Severe storm', icon: 'storm', category: 'storm' },
};

export function getWeatherInfo(code) {
  if (code === null || code === undefined) {
    return { label: 'Unavailable', short: 'N/A', icon: 'unknown', category: 'unknown' };
  }
  return WMO_CODES[code] || { label: `Condition (${code})`, short: 'Unknown', icon: 'cloud', category: 'cloudy' };
}

export function getUvCategory(uv) {
  if (uv === null || uv === undefined) return { label: 'Unavailable', color: 'slate' };
  if (uv < 3) return { label: 'Low', color: 'emerald' };
  if (uv < 6) return { label: 'Moderate', color: 'amber' };
  if (uv < 8) return { label: 'High', color: 'orange' };
  if (uv < 11) return { label: 'Very High', color: 'rose' };
  return { label: 'Extreme', color: 'purple' };
}
