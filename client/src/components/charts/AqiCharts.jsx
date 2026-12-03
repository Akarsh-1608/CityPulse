import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export function AqiTrendChart({ hourly, hours = 48 }) {
  if (!hourly?.time?.length) return null;

  const nowIdx = Math.max(
    0,
    hourly.time.findIndex((t) => new Date(t).getTime() >= Date.now() - 3600000)
  );
  const data = hourly.time.slice(nowIdx, nowIdx + hours).map((t, i) => {
    const idx = nowIdx + i;
    return {
      time: new Date(t).toLocaleString([], { weekday: 'short', hour: 'numeric' }),
      usAqi: hourly.us_aqi?.[idx] ?? null,
      euAqi: hourly.european_aqi?.[idx] ?? null,
    };
  });

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="aqiGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b826" />
          <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} interval="preserveStartEnd" />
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
          <Area
            type="monotone"
            dataKey="usAqi"
            name="US AQI (Forecast)"
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#aqiGrad)"
          />
          <Area
            type="monotone"
            dataKey="euAqi"
            name="European AQI (Forecast)"
            stroke="#6366f1"
            strokeWidth={1.5}
            fillOpacity={0}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PollutantForecastChart({ hourly, hours = 24 }) {
  if (!hourly?.time?.length) return null;

  const nowIdx = Math.max(
    0,
    hourly.time.findIndex((t) => new Date(t).getTime() >= Date.now() - 3600000)
  );
  const data = hourly.time.slice(nowIdx, nowIdx + hours).map((t, i) => {
    const idx = nowIdx + i;
    return {
      time: new Date(t).toLocaleTimeString([], { hour: 'numeric' }),
      pm25: hourly.pm2_5?.[idx] ?? null,
      pm10: hourly.pm10?.[idx] ?? null,
      no2: hourly.nitrogen_dioxide?.[idx] ?? null,
      o3: hourly.ozone?.[idx] ?? null,
    };
  });

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b826" />
          <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} unit=" µg" />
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
          <Bar dataKey="pm25" name="PM2.5 (µg/m³)" fill="#3b82f6" radius={[3, 3, 0, 0]} />
          <Bar dataKey="pm10" name="PM10 (µg/m³)" fill="#f59e0b" radius={[3, 3, 0, 0]} />
          <Bar dataKey="o3" name="O₃ (µg/m³)" fill="#10b981" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
