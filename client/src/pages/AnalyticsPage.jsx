import { useState, useEffect, useRef } from 'react';
import { Download, FileSpreadsheet, FileText, AlertTriangle, BarChart3, Loader2 } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { analyticsService } from '../services/analyticsService';
import { CitySearchInput } from '../components/layout/CitySearchInput';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { ErrorState } from '../components/common/ErrorState';
import { convertTemp, formatTemp, formatPrecipitation } from '../utils/formatters';
import { downloadCSV, downloadTextReport, exportSvgChartAsPng } from '../utils/exportUtils';

export function AnalyticsPage() {
  const { selectedCity } = useCity();
  const { settings } = useAuth();
  const { addToast } = useToast();

  const tempUnit = settings?.tempUnit || 'C';
  const unitSystem = settings?.unitSystem || 'metric';

  const [rangeMonths, setRangeMonths] = useState(12);
  const [data, setData] = useState(null);
  const [compareCity, setCompareCity] = useState(null);
  const [compareData, setCompareData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const tempChartRef = useRef(null);
  const rainChartRef = useRef(null);

  useEffect(() => {
    if (!selectedCity?.latitude || !selectedCity?.longitude) return;
    const controller = new AbortController();
    const end = new Date();
    end.setDate(end.getDate() - 2);
    const start = new Date(end);
    start.setMonth(start.getMonth() - rangeMonths);

    setLoading(true);
    setError(null);

    analyticsService
      .getHistorical({
        latitude: selectedCity.latitude,
        longitude: selectedCity.longitude,
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
        signal: controller.signal,
      })
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (err.name === 'CanceledError' || controller.signal.aborted) return;
        setError(err.message || 'Unable to load historical climate analytics.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [selectedCity?.latitude, selectedCity?.longitude, rangeMonths]);

  useEffect(() => {
    if (!compareCity) {
      setCompareData(null);
      return;
    }
    const controller = new AbortController();
    const end = new Date();
    end.setDate(end.getDate() - 2);
    const start = new Date(end);
    start.setMonth(start.getMonth() - rangeMonths);

    analyticsService
      .getHistorical({
        latitude: compareCity.latitude,
        longitude: compareCity.longitude,
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
        signal: controller.signal,
      })
      .then((res) => {
        if (!controller.signal.aborted) setCompareData(res);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [compareCity, rangeMonths]);

  const handleExportCsv = () => {
    if (!data?.dailyRows?.length) return;
    downloadCSV(`${selectedCity.name.toLowerCase()}-climate-history.csv`, data.dailyRows);
    addToast({ type: 'success', title: 'CSV exported', message: `Exported ${data.dailyRows.length} daily records.` });
  };

  const handleDownloadReport = () => {
    if (!data) return;
    const s = data.summary || {};
    const md = [
      `# CityPulse Climate & Weather Analytics Report — ${selectedCity.name}`,
      `Generated: ${new Date().toISOString()}`,
      `Period: ${data.startDate} to ${data.endDate}`,
      '',
      '## Summary Statistics',
      `- Average Temperature: ${formatTemp(s.avgTemp, tempUnit, 1)}`,
      `- Highest Recorded Temp: ${formatTemp(s.maxTemp, tempUnit, 1)}`,
      `- Lowest Recorded Temp: ${formatTemp(s.minTemp, tempUnit, 1)}`,
      `- Total Precipitation: ${formatPrecipitation(s.totalPrecip, unitSystem)}`,
      `- Mean Humidity: ${s.avgHumidity !== null && s.avgHumidity !== undefined ? `${s.avgHumidity.toFixed(1)}%` : 'Unavailable'}`,
      '',
      '## Monthly Climate Breakdown',
      ...(data.monthlyStats || []).map(
        (m) =>
          `- ${m.month}: Avg ${formatTemp(m.avgTemp, tempUnit, 1)}, Min ${formatTemp(m.minTemp, tempUnit, 1)}, Max ${formatTemp(m.maxTemp, tempUnit, 1)}, Precip ${formatPrecipitation(m.totalPrecip, unitSystem)}`
      ),
      '',
      `## Detected Weather Anomalies (${data.anomalies?.length || 0})`,
      ...(data.anomalies || []).map((a) => `- ${a.date}: ${a.type} (${a.detail})`),
    ].join('\n');

    downloadTextReport(`${selectedCity.name.toLowerCase()}-analytics-report.md`, md);
    addToast({ type: 'success', title: 'Report downloaded', message: 'Markdown climate report saved.' });
  };

  if (error && !data) {
    return <ErrorState title="Analytics unavailable" message={error} />;
  }

  const monthlyChartData = (data?.monthlyStats || []).map((m, idx) => {
    const cmp = compareData?.monthlyStats?.[idx];
    return {
      month: m.month,
      avgTemp: Number((convertTemp(m.avgTemp, tempUnit) ?? 0).toFixed(1)),
      compareAvgTemp: cmp ? Number((convertTemp(cmp.avgTemp, tempUnit) ?? 0).toFixed(1)) : undefined,
      precip: unitSystem === 'imperial' ? Number((m.totalPrecip / 25.4).toFixed(2)) : Number(m.totalPrecip.toFixed(1)),
      humidity: m.avgHumidity !== null ? Number(m.avgHumidity.toFixed(1)) : null,
    };
  });

  const seasonalData = data?.seasonalStats || [];
  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Historical Climate Analytics — {selectedCity.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Powered by Open-Meteo Historical Archive API · Real observed historical weather records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5">
            {[
              { m: 3, label: '3M' },
              { m: 6, label: '6M' },
              { m: 12, label: '1Y' },
            ].map((opt) => (
              <button
                key={opt.m}
                type="button"
                onClick={() => setRangeMonths(opt.m)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  rangeMonths === opt.m
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button type="button" onClick={handleExportCsv} disabled={!data} className="cp-btn-secondary text-xs">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button type="button" onClick={handleDownloadReport} disabled={!data} className="cp-btn-primary text-xs">
            <FileText className="h-3.5 w-3.5" /> Download Report
          </button>
        </div>
      </div>

      {/* Historical comparison city picker */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Historical City Overlay (Optional)
            </p>
            <p className="text-[11px] text-slate-500">
              Overlay another city&apos;s historical temperature curve against {selectedCity.name}
            </p>
          </div>
          <div className="flex w-full sm:w-auto flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <CitySearchInput
              placeholder="Compare history with city..."
              className="w-full sm:w-64"
              onSelect={setCompareCity}
            />
            {compareCity && (
              <button
                type="button"
                onClick={() => setCompareCity(null)}
                className="cp-btn-secondary text-xs"
              >
                Clear ({compareCity.name})
              </button>
            )}
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="cp-card flex items-center justify-center py-16 text-xs text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-brand-500" />
          Fetching Open-Meteo historical climate series...
        </div>
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card>
              <span className="text-xs text-slate-500">Period Mean Temp</span>
              <p className="mt-1 text-2xl font-bold">{formatTemp(summary.avgTemp, tempUnit, 1)}</p>
            </Card>
            <Card>
              <span className="text-xs text-slate-500">Peak / Low Temp</span>
              <p className="mt-1 text-lg font-bold">
                {formatTemp(summary.maxTemp, tempUnit)} / {formatTemp(summary.minTemp, tempUnit)}
              </p>
            </Card>
            <Card>
              <span className="text-xs text-slate-500">Total Rainfall</span>
              <p className="mt-1 text-2xl font-bold">{formatPrecipitation(summary.totalPrecip, unitSystem)}</p>
            </Card>
            <Card>
              <span className="text-xs text-slate-500">Mean Humidity</span>
              <p className="mt-1 text-2xl font-bold">
                {summary.avgHumidity !== null && summary.avgHumidity !== undefined
                  ? `${summary.avgHumidity.toFixed(0)}%`
                  : 'Unavailable'}
              </p>
            </Card>
          </div>

          {/* Trend Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card
              title="Historical Temperature Trend"
              subtitle="Monthly mean temperature (°C/°F)"
              action={
                <button
                  type="button"
                  onClick={() => exportSvgChartAsPng(tempChartRef.current, `${selectedCity.name}-temp-trend.png`)}
                  className="cp-btn-ghost text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> PNG
                </button>
              }
            >
              <div ref={tempChartRef} className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b826" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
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
                    <Line
                      type="monotone"
                      dataKey="avgTemp"
                      name={`${selectedCity.name} (°${tempUnit})`}
                      stroke="#337dff"
                      strokeWidth={2}
                    />
                    {compareCity && (
                      <Line
                        type="monotone"
                        dataKey="compareAvgTemp"
                        name={`${compareCity.name} (°${tempUnit})`}
                        stroke="#f97316"
                        strokeWidth={2}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card
              title="Monthly Rainfall Totals"
              subtitle={`Observed precipitation (${unitSystem === 'imperial' ? 'in' : 'mm'})`}
              action={
                <button
                  type="button"
                  onClick={() => exportSvgChartAsPng(rainChartRef.current, `${selectedCity.name}-rainfall.png`)}
                  className="cp-btn-ghost text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> PNG
                </button>
              }
            >
              <div ref={rainChartRef} className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b826" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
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
                    <Bar
                      dataKey="precip"
                      name={`Rainfall (${unitSystem === 'imperial' ? 'in' : 'mm'})`}
                      fill="#0ea5e9"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Humidity & Seasonal Analysis */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Humidity Trends" subtitle="Monthly average relative humidity (%)">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b826" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} domain={[0, 100]} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.92)',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="humidity"
                      name="Mean Humidity (%)"
                      stroke="#10b981"
                      fill="#10b98133"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Seasonal Climate Breakdown" subtitle="Aggregated by meteorological season">
              {seasonalData.length === 0 ? (
                <p className="text-xs text-slate-500">Select a 6M or 1Y window for seasonal analysis.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {seasonalData.map((s) => (
                    <div
                      key={s.season}
                      className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {s.season}
                        </span>
                        <BarChart3 className="h-3.5 w-3.5 text-brand-500" />
                      </div>
                      <p className="mt-2 text-lg font-bold">{formatTemp(s.avgTemp, tempUnit, 1)}</p>
                      <p className="text-[11px] text-slate-500">
                        Precip: {formatPrecipitation(s.totalPrecip, unitSystem)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Weather Anomalies */}
          <Card
            title="Detected Weather Anomalies"
            subtitle="Days exceeding ±2 standard deviations from period mean temperature or extreme daily rainfall"
          >
            {!data?.anomalies?.length ? (
              <p className="text-xs text-slate-500">
                No statistically significant anomalies detected in the selected window (or insufficient variance).
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {data.anomalies.slice(0, 12).map((a, idx) => (
                  <div
                    key={`${a.date}-${idx}`}
                    className="flex items-start gap-2.5 rounded-lg border border-amber-200/70 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 p-3 text-xs"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{a.date}</span>
                        <Badge tone="amber">{a.type}</Badge>
                      </div>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-400">{a.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
