import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { convertTemp, convertWindSpeed, formatShortDay } from '../../utils/formatters';

function useChartColors() {
  return {
    grid: '#94a3b826',
    axis: '#64748b',
    temp: '#337dff',
    feels: '#8b5cf6',
    max: '#f97316',
    min: '#0ea5e9',
    rainProb: '#3b82f6',
    rainAmt: '#06b6d4',
    humidity: '#10b981',
    wind: '#f59e0b',
  };
}

export function HourlyTempChart({ hourly, tempUnit = 'C', hours = 24 }) {
  const colors = useChartColors();
  if (!hourly?.time?.length) return null;

  const nowIdx = Math.max(
    0,
    hourly.time.findIndex((t) => new Date(t).getTime() >= Date.now() - 3600000)
  );
  const slice = hourly.time.slice(nowIdx, nowIdx + hours).map((t, i) => {
    const idx = nowIdx + i;
    return {
      time: new Date(t).toLocaleTimeString([], { hour: 'numeric' }),
      temp: Number(convertTemp(hourly.temperature_2m?.[idx], tempUnit)?.toFixed(1) ?? 0),
      feelsLike: Number(convertTemp(hourly.apparent_temperature?.[idx], tempUnit)?.toFixed(1) ?? 0),
    };
  });

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={slice} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors.temp} stopOpacity={0.28} />
              <stop offset="95%" stopColor={colors.temp} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
          <XAxis dataKey="time" tick={{ fontSize: 11, fill: colors.axis }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11, fill: colors.axis }} unit={`°${tempUnit}`} />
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
            dataKey="temp"
            name={`Temperature (°${tempUnit})`}
            stroke={colors.temp}
            strokeWidth={2}
            fill="url(#tempGrad)"
          />
          <Line
            type="monotone"
            dataKey="feelsLike"
            name={`Feels Like (°${tempUnit})`}
            stroke={colors.feels}
            strokeWidth={1.5}
            dot={false}
            strokeDasharray="4 4"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PrecipitationChart({ hourly, unitSystem = 'metric', hours = 24 }) {
  const colors = useChartColors();
  if (!hourly?.time?.length) return null;

  const nowIdx = Math.max(
    0,
    hourly.time.findIndex((t) => new Date(t).getTime() >= Date.now() - 3600000)
  );
  const slice = hourly.time.slice(nowIdx, nowIdx + hours).map((t, i) => {
    const idx = nowIdx + i;
    const rawMm = hourly.precipitation?.[idx] ?? 0;
    const amt = unitSystem === 'imperial' ? Number((rawMm / 25.4).toFixed(2)) : Number(rawMm.toFixed(1));
    return {
      time: new Date(t).toLocaleTimeString([], { hour: 'numeric' }),
      probability: hourly.precipitation_probability?.[idx] ?? 0,
      amount: amt,
    };
  });

  const amtUnit = unitSystem === 'imperial' ? 'in' : 'mm';

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={slice} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
          <XAxis dataKey="time" tick={{ fontSize: 11, fill: colors.axis }} interval="preserveStartEnd" />
          <YAxis yAxisId="prob" tick={{ fontSize: 11, fill: colors.axis }} domain={[0, 100]} unit="%" />
          <YAxis yAxisId="amt" orientation="right" tick={{ fontSize: 11, fill: colors.axis }} unit={amtUnit} />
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
          <Bar
            yAxisId="prob"
            dataKey="probability"
            name="Rain Probability (%)"
            fill={colors.rainProb}
            radius={[4, 4, 0, 0]}
            opacity={0.75}
          />
          <Line
            yAxisId="amt"
            type="monotone"
            dataKey="amount"
            name={`Rainfall (${amtUnit})`}
            stroke={colors.rainAmt}
            strokeWidth={2}
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HumidityWindChart({ hourly, unitSystem = 'metric', hours = 24 }) {
  const colors = useChartColors();
  if (!hourly?.time?.length) return null;

  const nowIdx = Math.max(
    0,
    hourly.time.findIndex((t) => new Date(t).getTime() >= Date.now() - 3600000)
  );
  const slice = hourly.time.slice(nowIdx, nowIdx + hours).map((t, i) => {
    const idx = nowIdx + i;
    return {
      time: new Date(t).toLocaleTimeString([], { hour: 'numeric' }),
      humidity: hourly.relative_humidity_2m?.[idx] ?? 0,
      wind: Number((convertWindSpeed(hourly.wind_speed_10m?.[idx], unitSystem) ?? 0).toFixed(1)),
    };
  });

  const windUnit = unitSystem === 'imperial' ? 'mph' : 'km/h';

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={slice} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
          <XAxis dataKey="time" tick={{ fontSize: 11, fill: colors.axis }} interval="preserveStartEnd" />
          <YAxis yAxisId="hum" tick={{ fontSize: 11, fill: colors.axis }} domain={[0, 100]} unit="%" />
          <YAxis yAxisId="wind" orientation="right" tick={{ fontSize: 11, fill: colors.axis }} unit={` ${windUnit}`} />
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
            yAxisId="hum"
            type="monotone"
            dataKey="humidity"
            name="Humidity (%)"
            stroke={colors.humidity}
            strokeWidth={2}
            dot={false}
          />
          <Line
            yAxisId="wind"
            type="monotone"
            dataKey="wind"
            name={`Wind (${windUnit})`}
            stroke={colors.wind}
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyRangeChart({ daily, tempUnit = 'C' }) {
  const colors = useChartColors();
  if (!daily?.time?.length) return null;

  const today = new Date().toISOString().slice(0, 10);
  const startIdx = Math.max(0, daily.time.findIndex((d) => d >= today));
  const data = daily.time.slice(startIdx).map((d, i) => {
    const idx = startIdx + i;
    return {
      day: formatShortDay(d),
      max: Number((convertTemp(daily.temperature_2m_max?.[idx], tempUnit) ?? 0).toFixed(1)),
      min: Number((convertTemp(daily.temperature_2m_min?.[idx], tempUnit) ?? 0).toFixed(1)),
    };
  });

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: colors.axis }} />
          <YAxis tick={{ fontSize: 11, fill: colors.axis }} unit={`°${tempUnit}`} />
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
          <Bar dataKey="max" name={`High (°${tempUnit})`} fill={colors.max} radius={[4, 4, 0, 0]} />
          <Bar dataKey="min" name={`Low (°${tempUnit})`} fill={colors.min} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
