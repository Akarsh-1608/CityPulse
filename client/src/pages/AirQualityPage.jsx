import { Wind, ShieldCheck, Info, Sun, AlertCircle } from 'lucide-react';
import { useCity } from '../context/CityContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { DashboardSkeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';
import { AqiTrendChart, PollutantForecastChart } from '../components/charts/AqiCharts';
import { getAqiCategory, POLLUTANT_META } from '../utils/aqiUtils';
import { getUvCategory } from '../utils/weatherCodes';

export function AirQualityPage() {
  const { selectedCity, airQualityData, weatherData, loading, error, refreshCityData } = useCity();

  if (loading && !airQualityData) return <DashboardSkeleton />;
  if (error && !airQualityData) {
    return <ErrorState title="Air quality data unavailable" message={error} onRetry={refreshCityData} />;
  }

  const current = airQualityData?.current || {};
  const hourly = airQualityData?.hourly || {};
  const usAqi = current.us_aqi ?? null;
  const euAqi = current.european_aqi ?? null;
  const aqiInfo = getAqiCategory(usAqi);
  const uv = current.uv_index ?? weatherData?.daily?.uv_index_max?.[0] ?? null;
  const uvInfo = getUvCategory(uv);

  const aqiScale = [
    { range: '0–50', label: 'Good', color: 'bg-emerald-500' },
    { range: '51–100', label: 'Moderate', color: 'bg-amber-500' },
    { range: '101–150', label: 'Sensitive Groups', color: 'bg-orange-500' },
    { range: '151–200', label: 'Unhealthy', color: 'bg-rose-500' },
    { range: '201–300', label: 'Very Unhealthy', color: 'bg-purple-500' },
    { range: '301+', label: 'Hazardous', color: 'bg-red-800' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Air Quality &amp; Atmospheric Health — {selectedCity.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            CAMS atmospheric model &amp; Open-Meteo Air Quality readings. Measured/current vs forecast values are clearly labeled.
          </p>
        </div>
        <Badge tone="brand">
          <Wind className="h-3.5 w-3.5" />
          Open-Meteo Air Quality API
        </Badge>
      </div>

      {/* Main AQI Banner */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Current Reading (Model/Station)
                </span>
                <Badge tone="neutral">Live Snapshot</Badge>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-2 sm:gap-3">
                <span className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-slate-100">
                  {usAqi !== null ? usAqi : 'Unavailable'}
                </span>
                <span className="text-sm text-slate-500">US AQI</span>
                {euAqi !== null && (
                  <span className="text-xs text-slate-400">| European AQI: {euAqi}</span>
                )}
              </div>
              <div className="mt-3">
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${aqiInfo.badgeClass}`}>
                  {aqiInfo.label}
                </span>
              </div>
            </div>

            <div className="max-w-sm rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <ShieldCheck className="h-4 w-4 text-brand-500" />
                Health Guidance
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {aqiInfo.advice}
              </p>
            </div>
          </div>

          {/* AQI Scale Legend */}
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-6">
            {aqiScale.map((s) => (
              <div key={s.range} className="rounded-lg border border-slate-100 dark:border-slate-800 p-2 text-center">
                <div className={`mx-auto mb-1.5 h-1.5 w-full rounded-full ${s.color}`} />
                <div className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                  {s.range}
                </div>
                <div className="truncate text-[10px] text-slate-500">{s.label}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="UV &amp; Environmental Context" subtitle="Current surface radiation & dust">
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3.5">
              <div className="flex items-center gap-2.5">
                <Sun className="h-5 w-5 text-amber-500" />
                <div>
                  <p className="text-xs text-slate-500">UV Index</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {uv !== null ? Number(uv).toFixed(1) : 'Unavailable'}
                  </p>
                </div>
              </div>
              <Badge tone="amber">{uvInfo.label}</Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3.5">
              <div>
                <p className="text-xs text-slate-500">Atmospheric Dust</p>
                <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {current.dust !== undefined && current.dust !== null
                    ? `${current.dust} µg/m³`
                    : 'Unavailable'}
                </p>
              </div>
              <Info className="h-4 w-4 text-slate-400" />
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-slate-100 dark:border-slate-800 p-3 text-[11px] text-slate-500 dark:text-slate-400">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>
                Values marked &ldquo;Unavailable&rdquo; are omitted by the upstream provider for this coordinate; CityPulse never substitutes synthetic readings.
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Pollutant Breakdown Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {POLLUTANT_META.map((p) => {
          const val = current[p.key];
          const available = val !== null && val !== undefined;
          const pct = available ? Math.min(100, Math.round((val / (p.threshold * 2)) * 100)) : 0;
          const elevated = available && val > p.threshold;

          return (
            <Card key={p.key}>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-400">{p.label}</span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{p.name}</h3>
                </div>
                <Badge tone={!available ? 'neutral' : elevated ? 'amber' : 'emerald'}>
                  {!available ? 'Unavailable' : elevated ? 'Elevated' : 'Within Guideline'}
                </Badge>
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {available ? Number(val).toFixed(1) : '—'}
                </span>
                {available && <span className="text-xs text-slate-400">{p.unit}</span>}
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full ${elevated ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                WHO reference guideline: {p.threshold} {p.unit}
              </p>
            </Card>
          );
        })}
      </div>

      {/* Forecast Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card
          title="48-Hour Air Quality Forecast"
          subtitle="Forecast US AQI & European AQI trajectory"
        >
          <AqiTrendChart hourly={hourly} hours={48} />
        </Card>
        <Card
          title="24-Hour Pollutant Forecast"
          subtitle="Forecast PM2.5, PM10, and Ozone concentrations"
        >
          <PollutantForecastChart hourly={hourly} hours={24} />
        </Card>
      </div>
    </div>
  );
}
