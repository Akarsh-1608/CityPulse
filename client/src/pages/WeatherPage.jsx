import { useState, useEffect } from 'react';
import { Calendar, Droplets, Wind, Sun, Thermometer } from 'lucide-react';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';
import { analyticsService } from '../services/analyticsService';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { DashboardSkeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';
import { WeatherIcon } from '../components/common/WeatherIcon';
import {
  HourlyTempChart,
  PrecipitationChart,
  HumidityWindChart,
  DailyRangeChart,
} from '../components/charts/WeatherCharts';
import { getWeatherInfo, getUvCategory } from '../utils/weatherCodes';
import {
  formatTemp,
  formatWind,
  formatPrecipitation,
  formatShortDay,
} from '../utils/formatters';

export function WeatherPage() {
  const { selectedCity, weatherData, loading, error, refreshCityData } = useCity();
  const { settings, updateSettings } = useAuth();
  const [forecastWindow, setForecastWindow] = useState(14);
  const [climateStats, setClimateStats] = useState(null);
  const [climateLoading, setClimateLoading] = useState(false);

  const tempUnit = settings?.tempUnit || 'C';
  const unitSystem = settings?.unitSystem || 'metric';

  // Fetch past-year monthly climate statistics from Open-Meteo archive via backend
  useEffect(() => {
    if (!selectedCity?.latitude || !selectedCity?.longitude) return;
    const controller = new AbortController();
    const end = new Date();
    end.setDate(end.getDate() - 2);
    const start = new Date(end);
    start.setFullYear(start.getFullYear() - 1);

    setClimateLoading(true);
    analyticsService
      .getHistorical({
        latitude: selectedCity.latitude,
        longitude: selectedCity.longitude,
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setClimateStats(data?.monthlyStats || null);
          setClimateLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setClimateStats(null);
          setClimateLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedCity?.latitude, selectedCity?.longitude]);

  if (loading && !weatherData) return <DashboardSkeleton />;
  if (error && !weatherData) {
    return <ErrorState title="Weather data unavailable" message={error} onRetry={refreshCityData} />;
  }

  const current = weatherData?.current || {};
  const hourly = weatherData?.hourly || {};
  const daily = weatherData?.daily || {};

  const todayStr = new Date().toISOString().slice(0, 10);
  const pastDays = (daily.time || [])
    .map((d, i) => ({ d, i }))
    .filter(({ d }) => d < todayStr);
  const upcomingDays = (daily.time || [])
    .map((d, i) => ({ d, i }))
    .filter(({ d }) => d >= todayStr)
    .slice(0, forecastWindow);

  const todayIdx = upcomingDays[0]?.i ?? 0;
  const maxTemp = daily.temperature_2m_max?.[todayIdx];
  const minTemp = daily.temperature_2m_min?.[todayIdx];
  const prevIdx = pastDays[pastDays.length - 1]?.i;
  const tempDelta =
    prevIdx !== undefined && maxTemp !== undefined && daily.temperature_2m_max?.[prevIdx] !== undefined
      ? maxTemp - daily.temperature_2m_max[prevIdx]
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Weather Intelligence — {selectedCity.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Extended forecast, recent history, precipitation, UV, and wind telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5">
            {['C', 'F'].map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => updateSettings({ tempUnit: u }).catch(() => {})}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  tempUnit === u
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                °{u}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5">
            {[
              { id: 'metric', label: 'Metric' },
              { id: 'imperial', label: 'Imperial' },
            ].map((sys) => (
              <button
                key={sys.id}
                type="button"
                onClick={() => updateSettings({ unitSystem: sys.id }).catch(() => {})}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  unitSystem === sys.id
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {sys.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick comparison vs yesterday */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Current Condition</span>
            <Thermometer className="h-4 w-4 text-brand-500" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <WeatherIcon code={current.weather_code} className="h-7 w-7" />
            <span className="text-2xl font-bold">{formatTemp(current.temperature_2m, tempUnit)}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">{getWeatherInfo(current.weather_code).label}</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Today vs Yesterday</span>
            <Calendar className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {tempDelta !== null
              ? `${tempDelta >= 0 ? '+' : ''}${(tempUnit === 'F' ? tempDelta * 1.8 : tempDelta).toFixed(1)}°${tempUnit}`
              : '—'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            High {formatTemp(maxTemp, tempUnit)} / Low {formatTemp(minTemp, tempUnit)}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Daily Precipitation</span>
            <Droplets className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {formatPrecipitation(daily.precipitation_sum?.[todayIdx], unitSystem)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Peak probability: {daily.precipitation_probability_max?.[todayIdx] ?? 0}%
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Peak UV &amp; Wind</span>
            <Sun className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-2xl font-bold">
              {daily.uv_index_max?.[todayIdx] !== undefined ? Number(daily.uv_index_max[todayIdx]).toFixed(1) : '—'}
            </span>
            <Badge tone="amber">{getUvCategory(daily.uv_index_max?.[todayIdx]).label}</Badge>
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <Wind className="h-3.5 w-3.5" /> Max {formatWind(daily.wind_speed_10m_max?.[todayIdx], unitSystem)}
          </p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="48-Hour Temperature & Feels-Like" subtitle="Hourly temperature trajectory">
          <HourlyTempChart hourly={hourly} tempUnit={tempUnit} hours={48} />
        </Card>
        <Card title="48-Hour Humidity & Wind Speed" subtitle="Atmospheric moisture and wind forecast">
          <HumidityWindChart hourly={hourly} unitSystem={unitSystem} hours={48} />
        </Card>
        <Card title="48-Hour Rainfall Forecast" subtitle="Precipitation probability & accumulation">
          <PrecipitationChart hourly={hourly} unitSystem={unitSystem} hours={48} />
        </Card>
        <Card title="Extended Daily Temperature Range" subtitle="Daily high and low comparison">
          <DailyRangeChart daily={daily} tempUnit={tempUnit} />
        </Card>
      </div>

      {/* Extended Forecast Table */}
      <Card
        title="Extended Daily Forecast"
        subtitle={`Showing ${upcomingDays.length} forecast days`}
        action={
          <div className="flex gap-1">
            {[7, 14].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setForecastWindow(w)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  forecastWindow === w
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {w} Days
              </button>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2.5 pr-4 font-medium">Date</th>
                <th className="py-2.5 pr-4 font-medium">Condition</th>
                <th className="py-2.5 pr-4 font-medium">Low / High</th>
                <th className="py-2.5 pr-4 font-medium">Rain Prob.</th>
                <th className="py-2.5 pr-4 font-medium">Precip.</th>
                <th className="py-2.5 pr-4 font-medium">Max Wind</th>
                <th className="py-2.5 font-medium">UV Max</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingDays.map(({ d, i }) => (
                <tr key={d} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                    {formatShortDay(d)}
                  </td>
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2">
                      <WeatherIcon code={daily.weather_code?.[i]} className="h-4 w-4" />
                      <span>{getWeatherInfo(daily.weather_code?.[i]).label}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-4 font-mono">
                    {formatTemp(daily.temperature_2m_min?.[i], tempUnit)} /{' '}
                    <span className="font-semibold">{formatTemp(daily.temperature_2m_max?.[i], tempUnit)}</span>
                  </td>
                  <td className="py-2.5 pr-4 text-sky-600 dark:text-sky-400">
                    {daily.precipitation_probability_max?.[i] ?? 0}%
                  </td>
                  <td className="py-2.5 pr-4">
                    {formatPrecipitation(daily.precipitation_sum?.[i], unitSystem)}
                  </td>
                  <td className="py-2.5 pr-4">
                    {formatWind(daily.wind_speed_10m_max?.[i], unitSystem)}
                  </td>
                  <td className="py-2.5">
                    {daily.uv_index_max?.[i] !== undefined ? Number(daily.uv_index_max[i]).toFixed(1) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Recent Weather History & Monthly Climate */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Recent 5-Day Observed History" subtitle="Open-Meteo recent daily observations">
          {pastDays.length === 0 ? (
            <p className="text-xs text-slate-500">Recent historical observations unavailable.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pastDays.map(({ d, i }) => (
                <div key={d} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {formatShortDay(d)}
                  </span>
                  <span className="text-slate-500">{getWeatherInfo(daily.weather_code?.[i]).short}</span>
                  <span className="text-sky-600 dark:text-sky-400">
                    {formatPrecipitation(daily.precipitation_sum?.[i], unitSystem)}
                  </span>
                  <span className="font-mono">
                    {formatTemp(daily.temperature_2m_min?.[i], tempUnit)} –{' '}
                    {formatTemp(daily.temperature_2m_max?.[i], tempUnit)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="12-Month Climate Statistics" subtitle="Aggregated from Open-Meteo Historical Archive">
          {climateLoading ? (
            <p className="text-xs text-slate-500">Loading historical climate averages...</p>
          ) : !climateStats || climateStats.length === 0 ? (
            <p className="text-xs text-slate-500">
              Connect the CityPulse backend server to view 12-month historical climate averages.
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {climateStats.map((m) => (
                <div key={m.month} className="flex items-center justify-between py-2 text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{m.month}</span>
                  <span className="text-slate-500">
                    Avg {formatTemp(m.avgTemp, tempUnit, 1)}
                  </span>
                  <span className="text-sky-600 dark:text-sky-400">
                    Rain {formatPrecipitation(m.totalPrecip, unitSystem)}
                  </span>
                  <span className="font-mono text-slate-400">
                    {formatTemp(m.minTemp, tempUnit)} / {formatTemp(m.maxTemp, tempUnit)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
