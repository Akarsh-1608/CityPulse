import { useState, useEffect, useCallback } from 'react';
import {
  GitCompare,
  Plus,
  Trash2,
  Bookmark,
  ArrowUpDown,
  Loader2,
  FolderOpen,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { weatherService } from '../services/weatherService';
import { analyticsService } from '../services/analyticsService';
import { comparisonService } from '../services/comparisonService';
import { CitySearchInput } from '../components/layout/CitySearchInput';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { WeatherIcon } from '../components/common/WeatherIcon';
import { getWeatherInfo } from '../utils/weatherCodes';
import { getAqiCategory } from '../utils/aqiUtils';
import { convertTemp, formatTemp, formatWind } from '../utils/formatters';

export function ComparisonPage() {
  const { selectedCity } = useCity();
  const { isAuthenticated, settings } = useAuth();
  const { addToast } = useToast();

  const tempUnit = settings?.tempUnit || 'C';
  const unitSystem = settings?.unitSystem || 'metric';

  const [cities, setCities] = useState(() => {
    const base = selectedCity ? [selectedCity] : [];
    const fallbackSecond =
      selectedCity?.name === 'Tokyo'
        ? { name: 'London', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London' }
        : { name: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503, timezone: 'Asia/Tokyo' };
    return [...base, fallbackSecond];
  });

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState('temperature');
  const [sortDir, setSortDir] = useState('desc');
  const [maxAqiFilter, setMaxAqiFilter] = useState('all');
  const [comparisonName, setComparisonName] = useState('');
  const [savedComparisons, setSavedComparisons] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadComparisonData = useCallback(async (cityList) => {
    if (!cityList.length) {
      setRows([]);
      return;
    }
    setLoading(true);
    try {
      const end = new Date();
      end.setDate(end.getDate() - 2);
      const start = new Date(end);
      start.setDate(start.getDate() - 30);
      const startDate = start.toISOString().slice(0, 10);
      const endDate = end.toISOString().slice(0, 10);

      const enriched = await Promise.all(
        cityList.map(async (city) => {
          const [weather, aqi, history] = await Promise.all([
            weatherService
              .getWeather({ latitude: city.latitude, longitude: city.longitude, days: 7, pastDays: 0 })
              .catch(() => null),
            weatherService
              .getAirQuality({ latitude: city.latitude, longitude: city.longitude, days: 1 })
              .catch(() => null),
            analyticsService
              .getHistorical({ latitude: city.latitude, longitude: city.longitude, startDate, endDate })
              .catch(() => null),
          ]);

          const cur = weather?.current || {};
          const daily = weather?.daily || {};
          const hourly = weather?.hourly || {};
          const nowIdx = Math.max(
            0,
            hourly.time?.findIndex((t) => new Date(t).getTime() >= Date.now() - 3600000) ?? 0
          );

          return {
            city,
            temperature: cur.temperature_2m ?? null,
            feelsLike: cur.apparent_temperature ?? null,
            humidity: cur.relative_humidity_2m ?? null,
            windSpeed: cur.wind_speed_10m ?? null,
            rainProb: hourly.precipitation_probability?.[nowIdx] ?? daily.precipitation_probability_max?.[0] ?? null,
            weatherCode: cur.weather_code ?? null,
            nextDayHigh: daily.temperature_2m_max?.[1] ?? null,
            nextDayCode: daily.weather_code?.[1] ?? null,
            usAqi: aqi?.current?.us_aqi ?? null,
            pm25: aqi?.current?.pm2_5 ?? null,
            histAvgTemp: history?.summary?.avgTemp ?? null,
            histTotalPrecip: history?.summary?.totalPrecip ?? null,
          };
        })
      );
      setRows(enriched);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComparisonData(cities);
  }, [cities, loadComparisonData]);

  useEffect(() => {
    if (!isAuthenticated) return;
    comparisonService
      .list()
      .then(setSavedComparisons)
      .catch(() => {});
  }, [isAuthenticated]);

  const handleAddCity = (city) => {
    if (cities.length >= 5) {
      addToast({ type: 'warning', title: 'Limit reached', message: 'You can compare up to 5 cities at once.' });
      return;
    }
    const exists = cities.some(
      (c) => Math.abs(c.latitude - city.latitude) < 0.05 && Math.abs(c.longitude - city.longitude) < 0.05
    );
    if (exists) {
      addToast({ type: 'info', title: 'Already added', message: `${city.name} is already in the comparison.` });
      return;
    }
    setCities((prev) => [...prev, city]);
  };

  const handleRemoveCity = (idx) => {
    if (cities.length <= 2) {
      addToast({ type: 'warning', title: 'Minimum 2 cities', message: 'Select at least 2 cities to compare.' });
      return;
    }
    setCities((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveComparison = async () => {
    if (!isAuthenticated) {
      addToast({ type: 'info', title: 'Sign in required', message: 'Sign in to save city comparisons.' });
      return;
    }
    if (cities.length < 2) return;
    setSaving(true);
    try {
      const name = comparisonName.trim() || cities.map((c) => c.name).join(' vs ');
      const saved = await comparisonService.save({ name, cities });
      setSavedComparisons((prev) => [saved, ...prev]);
      setComparisonName('');
      addToast({ type: 'success', title: 'Comparison saved', message: `"${saved.name}" saved to your account.` });
    } catch (err) {
      addToast({ type: 'error', title: 'Save failed', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSaved = async (id) => {
    try {
      await comparisonService.remove(id);
      setSavedComparisons((prev) => prev.filter((c) => c._id !== id));
      addToast({ type: 'success', title: 'Deleted', message: 'Saved comparison removed.' });
    } catch (err) {
      addToast({ type: 'error', title: 'Delete failed', message: err.message });
    }
  };

  const filteredRows = rows
    .filter((r) => {
      if (maxAqiFilter === 'good') return r.usAqi !== null && r.usAqi <= 50;
      if (maxAqiFilter === 'moderate') return r.usAqi !== null && r.usAqi <= 100;
      return true;
    })
    .sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      // Never treat unavailable (null) values as 0 or valid in comparisons
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return sortDir === 'asc' ? av - bv : bv - av;
    });

  const chartData = filteredRows.map((r) => ({
    name: r.city.name,
    temp: r.temperature !== null ? Number(convertTemp(r.temperature, tempUnit).toFixed(1)) : null,
    feelsLike: r.feelsLike !== null ? Number(convertTemp(r.feelsLike, tempUnit).toFixed(1)) : null,
    aqi: r.usAqi,
    humidity: r.humidity,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            City Comparison
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Compare 2–5 cities side-by-side across live weather, forecast, air quality, and 30-day climate data
          </p>
        </div>

        <div className="flex w-full sm:w-auto flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <input
            type="text"
            value={comparisonName}
            onChange={(e) => setComparisonName(e.target.value)}
            placeholder="Comparison title (optional)"
            className="cp-input w-full sm:w-48"
          />
          <button
            type="button"
            onClick={handleSaveComparison}
            disabled={saving || cities.length < 2}
            className="cp-btn-primary"
          >
            <Bookmark className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Comparison'}
          </button>
        </div>
      </div>

      {/* Add Cities & Controls */}
      <Card>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <CitySearchInput
              placeholder="Add a city to compare (2–5)..."
              className="w-full sm:w-72"
              onSelect={handleAddCity}
            />
            {cities.map((c, idx) => (
              <span
                key={`${c.name}-${c.latitude}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs font-medium"
              >
                {c.name}
                {cities.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCity(idx)}
                    aria-label={`Remove ${c.name}`}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 text-slate-500">
              <ArrowUpDown className="h-3.5 w-3.5" />
              Sort:
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="cp-input w-auto py-1 text-xs"
              >
                <option value="temperature">Temperature</option>
                <option value="humidity">Humidity</option>
                <option value="windSpeed">Wind Speed</option>
                <option value="rainProb">Rain Probability</option>
                <option value="usAqi">Air Quality (AQI)</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="cp-btn-secondary py-1 text-xs"
            >
              {sortDir === 'asc' ? 'Asc ↑' : 'Desc ↓'}
            </button>
            <select
              value={maxAqiFilter}
              onChange={(e) => setMaxAqiFilter(e.target.value)}
              aria-label="Filter by Air Quality"
              className="cp-input w-auto py-1 text-xs"
            >
              <option value="all">All AQI Levels</option>
              <option value="good">Good AQI (≤ 50)</option>
              <option value="moderate">Moderate or Better (≤ 100)</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Comparison Table */}
      <Card
        title="Side-by-Side Metrics"
        subtitle={loading ? 'Refreshing live telemetry...' : 'Unavailable values are excluded from rankings'}
      >
        {loading && rows.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-xs text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-500" />
            Loading city metrics...
          </div>
        ) : filteredRows.length === 0 ? (
          <EmptyState
            icon={GitCompare}
            title="No cities match the current filter"
            description="Reset the AQI filter or add more cities to compare."
          />
        ) : (
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-2.5 pr-4 font-medium">City</th>
                  <th className="py-2.5 pr-4 font-medium">Condition</th>
                  <th className="py-2.5 pr-4 font-medium">Temp</th>
                  <th className="py-2.5 pr-4 font-medium">Feels Like</th>
                  <th className="py-2.5 pr-4 font-medium">Humidity</th>
                  <th className="py-2.5 pr-4 font-medium">Wind</th>
                  <th className="py-2.5 pr-4 font-medium">Rain Prob.</th>
                  <th className="py-2.5 pr-4 font-medium">US AQI</th>
                  <th className="py-2.5 pr-4 font-medium">Tomorrow</th>
                  <th className="py-2.5 font-medium">30d Avg Temp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRows.map((r) => {
                  const aqiCat = getAqiCategory(r.usAqi);
                  return (
                    <tr key={`${r.city.name}-${r.city.latitude}`}>
                      <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100">
                        {r.city.name}
                        <span className="block text-[11px] font-normal text-slate-400">
                          {r.city.country}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-1.5">
                          <WeatherIcon code={r.weatherCode} className="h-4 w-4" />
                          <span>{getWeatherInfo(r.weatherCode).short}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono font-semibold">
                        {r.temperature !== null ? formatTemp(r.temperature, tempUnit, 1) : 'Unavailable'}
                      </td>
                      <td className="py-3 pr-4 font-mono">
                        {r.feelsLike !== null ? formatTemp(r.feelsLike, tempUnit, 1) : 'Unavailable'}
                      </td>
                      <td className="py-3 pr-4">
                        {r.humidity !== null ? `${r.humidity}%` : 'Unavailable'}
                      </td>
                      <td className="py-3 pr-4">
                        {r.windSpeed !== null ? formatWind(r.windSpeed, unitSystem) : 'Unavailable'}
                      </td>
                      <td className="py-3 pr-4 text-sky-600 dark:text-sky-400">
                        {r.rainProb !== null ? `${r.rainProb}%` : 'Unavailable'}
                      </td>
                      <td className="py-3 pr-4">
                        {r.usAqi !== null ? (
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${aqiCat.badgeClass}`}>
                            {r.usAqi} · {aqiCat.label}
                          </span>
                        ) : (
                          <span className="text-slate-400">Unavailable</span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {r.nextDayHigh !== null ? (
                          <span className="inline-flex items-center gap-1">
                            <WeatherIcon code={r.nextDayCode} className="h-3.5 w-3.5" />
                            {formatTemp(r.nextDayHigh, tempUnit)}
                          </span>
                        ) : (
                          'Unavailable'
                        )}
                      </td>
                      <td className="py-3 font-mono">
                        {r.histAvgTemp !== null ? formatTemp(r.histAvgTemp, tempUnit, 1) : 'Unavailable'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Comparison Charts */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card title="Temperature Comparison" subtitle={`Actual vs feels-like (°${tempUnit})`}>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b826" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} unit={`°${tempUnit}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.92)',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="temp" name={`Temp (°${tempUnit})`} fill="#337dff" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="feelsLike" name={`Feels Like (°${tempUnit})`} fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Humidity &amp; Air Quality Comparison" subtitle="Relative humidity (%) vs US AQI">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b826" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.92)',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="humidity" name="Humidity (%)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="aqi" name="US AQI" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Saved Comparisons */}
      {isAuthenticated && (
        <Card title="Saved Comparisons" subtitle="Load or manage your saved multi-city presets">
          {savedComparisons.length === 0 ? (
            <p className="text-xs text-slate-500">No saved comparisons yet. Click &ldquo;Save Comparison&rdquo; above to store one.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {savedComparisons.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {item.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {item.cities?.map((c) => c.name).join(' · ')}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCities(item.cities)}
                      title="Load comparison"
                      className="rounded p-1.5 text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950/40"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(item._id)}
                      title="Delete comparison"
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
