import {
  Star,
  RefreshCw,
  Droplets,
  Wind,
  Gauge,
  Eye,
  Sun,
  Sunrise,
  Sunset,
  CloudRain,
  Clock,
  ArrowRight,
  History,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { DashboardSkeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';
import { WeatherIcon } from '../components/common/WeatherIcon';
import { HourlyTempChart, PrecipitationChart } from '../components/charts/WeatherCharts';
import { getWeatherInfo, getUvCategory } from '../utils/weatherCodes';
import { getAqiCategory } from '../utils/aqiUtils';
import {
  formatTemp,
  formatWind,
  formatWindDirection,
  formatPressure,
  formatVisibility,
  formatTime,
  formatShortDay,
  formatRelativeTime,
} from '../utils/formatters';

export function DashboardPage() {
  const {
    selectedCity,
    selectCity,
    weatherData,
    airQualityData,
    loading,
    error,
    lastUpdated,
    refreshCityData,
    favorites,
    isFavorite,
    toggleFavorite,
    recentSearches,
  } = useCity();
  const { settings } = useAuth();
  const { addToast } = useToast();

  const tempUnit = settings?.tempUnit || 'C';
  const unitSystem = settings?.unitSystem || 'metric';

  const handleToggleFavorite = async () => {
    try {
      const res = await toggleFavorite(selectedCity);
      addToast({
        type: 'success',
        title: res.action === 'added' ? 'Added to Favorites' : 'Removed from Favorites',
        message: `${selectedCity.name} ${res.action === 'added' ? 'saved to' : 'removed from'} your favorite cities.`,
      });
    } catch (err) {
      addToast({ type: 'error', title: 'Action failed', message: err.message });
    }
  };

  if (loading && !weatherData) {
    return <DashboardSkeleton />;
  }

  if (error && !weatherData) {
    return <ErrorState title="Could not load city weather" message={error} onRetry={refreshCityData} />;
  }

  const current = weatherData?.current || {};
  const hourly = weatherData?.hourly || {};
  const daily = weatherData?.daily || {};
  const tz = weatherData?.timezone || selectedCity?.timezone;

  // Find current hour index in hourly array for visibility & UV & rain probability
  const nowIsoPrefix = new Date().toISOString().slice(0, 13);
  let currentHourIdx = hourly.time?.findIndex((t) => t.startsWith(nowIsoPrefix));
  if (currentHourIdx === undefined || currentHourIdx < 0) {
    currentHourIdx = hourly.time?.findIndex((t) => new Date(t).getTime() >= Date.now() - 3600000) ?? 0;
  }
  if (currentHourIdx < 0) currentHourIdx = 0;

  const todayStr = new Date().toISOString().slice(0, 10);
  let todayDailyIdx = daily.time?.findIndex((d) => d >= todayStr) ?? 0;
  if (todayDailyIdx < 0) todayDailyIdx = 0;

  const visibility = hourly.visibility?.[currentHourIdx];
  const currentUv = hourly.uv_index?.[currentHourIdx] ?? daily.uv_index_max?.[todayDailyIdx];
  const rainProbNow =
    hourly.precipitation_probability?.[currentHourIdx] ??
    daily.precipitation_probability_max?.[todayDailyIdx];
  const sunrise = daily.sunrise?.[todayDailyIdx];
  const sunset = daily.sunset?.[todayDailyIdx];

  const weatherInfo = getWeatherInfo(current.weather_code);
  const uvInfo = getUvCategory(currentUv);
  const usAqi = airQualityData?.current?.us_aqi;
  const aqiInfo = getAqiCategory(usAqi);

  const next24Hours = (hourly.time || [])
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => new Date(t).getTime() >= Date.now() - 3600000)
    .slice(0, 12);

  const next7Days = (daily.time || [])
    .map((d, i) => ({ d, i }))
    .filter(({ d }) => d >= todayStr)
    .slice(0, 7);

  const summaryText = (() => {
    const high = formatTemp(daily.temperature_2m_max?.[todayDailyIdx], tempUnit);
    const low = formatTemp(daily.temperature_2m_min?.[todayDailyIdx], tempUnit);
    const rainText =
      rainProbNow !== null && rainProbNow !== undefined
        ? `${rainProbNow}% precipitation chance`
        : 'precipitation data unavailable';
    return `${weatherInfo.label} right now at ${formatTemp(current.temperature_2m, tempUnit)} (feels like ${formatTemp(current.apparent_temperature, tempUnit)}). Today's range is ${low} to ${high} with ${rainText}.`;
  })();

  const favActive = isFavorite(selectedCity);

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {selectedCity.name}
            </h1>
            {selectedCity.country && <Badge tone="brand">{selectedCity.country}</Badge>}
            <span className="font-mono text-xs text-slate-400">
              {selectedCity.latitude.toFixed(2)}°, {selectedCity.longitude.toFixed(2)}°
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            Last updated: {lastUpdated ? `${formatRelativeTime(lastUpdated)} (${new Date(lastUpdated).toLocaleTimeString()})` : '—'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleFavorite}
            className={`cp-btn-secondary ${
              favActive ? 'border-amber-300 bg-amber-50/70 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300' : ''
            }`}
          >
            <Star className={`h-4 w-4 ${favActive ? 'fill-amber-400 text-amber-500' : ''}`} />
            {favActive ? 'Favorited' : 'Save Favorite'}
          </button>
          <button
            type="button"
            onClick={refreshCityData}
            disabled={loading}
            className="cp-btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Shortcuts: Favorites & Recent Searches */}
      {(favorites.length > 0 || recentSearches.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {favorites.slice(0, 4).map((fav, idx) => (
            <button
              key={`fav-${fav._id || idx}`}
              type="button"
              onClick={() => selectCity(fav, { recordHistory: false })}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/30 px-3 py-1 text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-950/60 transition-colors"
            >
              <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
              {fav.name}
            </button>
          ))}
          {recentSearches.slice(0, 4).map((rec, idx) => (
            <button
              key={`rec-${rec._id || idx}`}
              type="button"
              onClick={() => selectCity(rec, { recordHistory: false })}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <History className="h-3 w-3 text-slate-400" />
              {rec.name}
            </button>
          ))}
        </div>
      )}

      {/* Hero Weather + AQI Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-5">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                <WeatherIcon code={current.weather_code} className="h-9 w-9" />
              </div>
              <div>
                <div className="text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {formatTemp(current.temperature_2m, tempUnit)}
                </div>
                <p className="mt-0.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {weatherInfo.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Feels like {formatTemp(current.apparent_temperature, tempUnit)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 w-full sm:w-auto sm:min-w-[240px]">
              <div>
                <span className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-slate-400">
                  <Sunrise className="h-3.5 w-3.5 text-amber-500" /> Sunrise
                </span>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {formatTime(sunrise, tz)}
                </p>
              </div>
              <div>
                <span className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-slate-400">
                  <Sunset className="h-3.5 w-3.5 text-orange-500" /> Sunset
                </span>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {formatTime(sunset, tz)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-800 dark:text-slate-100">Weather Summary: </span>
            {summaryText}
          </div>
        </Card>

        <Card
          title="Air Quality Overview"
          subtitle="Live Open-Meteo atmospheric reading"
          action={
            <Link
              to="/air-quality"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              Details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                {usAqi ?? '—'}
              </span>
              <span className="ml-1.5 text-xs text-slate-400">US AQI</span>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${aqiInfo.badgeClass}`}>
              {aqiInfo.label}
            </span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {aqiInfo.advice}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
            <div>
              <span className="text-slate-400">PM2.5</span>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {airQualityData?.current?.pm2_5 !== undefined ? `${airQualityData.current.pm2_5} µg/m³` : '—'}
              </p>
            </div>
            <div>
              <span className="text-slate-400">PM10</span>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {airQualityData?.current?.pm10 !== undefined ? `${airQualityData.current.pm10} µg/m³` : '—'}
              </p>
            </div>
            <div>
              <span className="text-slate-400">O₃</span>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {airQualityData?.current?.ozone !== undefined ? `${airQualityData.current.ozone} µg/m³` : '—'}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Key Metric Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <MetricTile
          icon={Droplets}
          label="Humidity"
          value={current.relative_humidity_2m !== undefined ? `${current.relative_humidity_2m}%` : '—'}
        />
        <MetricTile
          icon={Wind}
          label="Wind"
          value={formatWind(current.wind_speed_10m, unitSystem)}
          sub={formatWindDirection(current.wind_direction_10m)}
        />
        <MetricTile
          icon={Gauge}
          label="Pressure"
          value={formatPressure(current.pressure_msl, unitSystem)}
        />
        <MetricTile
          icon={Eye}
          label="Visibility"
          value={formatVisibility(visibility, unitSystem)}
        />
        <MetricTile
          icon={Sun}
          label="UV Index"
          value={currentUv !== undefined && currentUv !== null ? Number(currentUv).toFixed(1) : '—'}
          sub={uvInfo.label}
        />
        <MetricTile
          icon={CloudRain}
          label="Rain Chance"
          value={rainProbNow !== undefined && rainProbNow !== null ? `${rainProbNow}%` : '—'}
        />
      </div>

      {/* Hourly Forecast Strip */}
      <Card
        title="Hourly Forecast"
        subtitle="Next 12 hours"
        action={
          <Link to="/weather" className="text-xs font-medium text-brand-600 dark:text-brand-400">
            Full weather &rarr;
          </Link>
        }
      >
        <div className="flex gap-3 overflow-x-auto pb-2">
          {next24Hours.map(({ t, i }) => (
            <div
              key={t}
              className="flex min-w-[84px] flex-col items-center rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-3 text-center"
            >
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {new Date(t).toLocaleTimeString([], { hour: 'numeric' })}
              </span>
              <WeatherIcon code={hourly.weather_code?.[i]} className="my-2 h-6 w-6" />
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {formatTemp(hourly.temperature_2m?.[i], tempUnit)}
              </span>
              <span className="mt-1 text-[11px] text-sky-600 dark:text-sky-400">
                {hourly.precipitation_probability?.[i] ?? 0}% rain
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="24-Hour Temperature Trend" subtitle="Actual vs feels-like temperature">
          <HourlyTempChart hourly={hourly} tempUnit={tempUnit} hours={24} />
        </Card>
        <Card title="24-Hour Precipitation Forecast" subtitle="Probability and expected volume">
          <PrecipitationChart hourly={hourly} unitSystem={unitSystem} hours={24} />
        </Card>
      </div>

      {/* 7-Day Forecast */}
      <Card title="7-Day Forecast" subtitle="Daily high/low temperature & rain outlook">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {next7Days.map(({ d, i }) => {
            const info = getWeatherInfo(daily.weather_code?.[i]);
            return (
              <div key={d} className="grid grid-cols-12 items-center gap-2 py-3 text-sm">
                <div className="col-span-4 sm:col-span-3 font-medium text-slate-900 dark:text-slate-100">
                  {i === todayDailyIdx ? 'Today' : formatShortDay(d)}
                </div>
                <div className="col-span-4 sm:col-span-4 flex items-center gap-2">
                  <WeatherIcon code={daily.weather_code?.[i]} className="h-5 w-5 shrink-0" />
                  <span className="truncate text-xs text-slate-600 dark:text-slate-300">
                    {info.short}
                  </span>
                </div>
                <div className="hidden sm:block sm:col-span-2 text-xs text-sky-600 dark:text-sky-400">
                  {daily.precipitation_probability_max?.[i] ?? 0}% rain
                </div>
                <div className="col-span-4 sm:col-span-3 flex items-center justify-end gap-2 font-mono text-xs">
                  <span className="text-slate-400">{formatTemp(daily.temperature_2m_min?.[i], tempUnit)}</span>
                  <span className="text-slate-300 dark:text-slate-700">/</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatTemp(daily.temperature_2m_max?.[i], tempUnit)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function MetricTile({ icon: Icon, label, value, sub }) {
  return (
    <div className="cp-card p-4">
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{label}</span>
        <Icon className="h-4 w-4 text-brand-500" />
      </div>
      <div className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-100">{value}</div>
      {sub && <div className="mt-0.5 truncate text-[11px] text-slate-400">{sub}</div>}
    </div>
  );
}
