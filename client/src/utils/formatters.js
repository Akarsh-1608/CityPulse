export function convertTemp(celsius, unit = 'C') {
  if (celsius === null || celsius === undefined || Number.isNaN(Number(celsius))) return null;
  const val = Number(celsius);
  return unit === 'F' ? (val * 9) / 5 + 32 : val;
}

export function formatTemp(celsius, unit = 'C', decimals = 0) {
  const val = convertTemp(celsius, unit);
  if (val === null) return '—';
  return `${val.toFixed(decimals)}°${unit}`;
}

export function convertWindSpeed(kmh, system = 'metric') {
  if (kmh === null || kmh === undefined || Number.isNaN(Number(kmh))) return null;
  const val = Number(kmh);
  return system === 'imperial' ? val * 0.621371 : val;
}

export function formatWind(kmh, system = 'metric') {
  const val = convertWindSpeed(kmh, system);
  if (val === null) return '—';
  return `${val.toFixed(1)} ${system === 'imperial' ? 'mph' : 'km/h'}`;
}

export function formatWindDirection(degrees) {
  if (degrees === null || degrees === undefined || Number.isNaN(Number(degrees))) return '—';
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((Number(degrees) % 360) / 22.5)) % 16;
  return `${dirs[idx]} (${Math.round(degrees)}°)`;
}

export function formatPressure(hpa, system = 'metric') {
  if (hpa === null || hpa === undefined || Number.isNaN(Number(hpa))) return '—';
  const val = Number(hpa);
  if (system === 'imperial') {
    return `${(val * 0.02953).toFixed(2)} inHg`;
  }
  return `${Math.round(val)} hPa`;
}

export function formatVisibility(meters, system = 'metric') {
  if (meters === null || meters === undefined || Number.isNaN(Number(meters))) return '—';
  const km = Number(meters) / 1000;
  if (system === 'imperial') {
    return `${(km * 0.621371).toFixed(1)} mi`;
  }
  return `${km.toFixed(1)} km`;
}

export function formatPrecipitation(mm, system = 'metric') {
  if (mm === null || mm === undefined || Number.isNaN(Number(mm))) return '—';
  const val = Number(mm);
  if (system === 'imperial') {
    return `${(val / 25.4).toFixed(2)} in`;
  }
  return `${val.toFixed(1)} mm`;
}

export function formatTime(isoString, timezone) {
  if (!isoString) return '—';
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone || undefined,
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatShortDay(isoDate) {
  if (!isoDate) return '—';
  try {
    const [y, m, d] = isoDate.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function formatRelativeTime(timestamp) {
  if (!timestamp) return 'Never';
  const diffMs = Date.now() - new Date(timestamp).getTime();
  const sec = Math.max(0, Math.floor(diffMs / 1000));
  if (sec < 10) return 'Just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(timestamp).toLocaleDateString();
}
