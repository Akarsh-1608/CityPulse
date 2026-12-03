import {
  Sun,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudLightning,
  Snowflake,
  HelpCircle,
} from 'lucide-react';
import { getWeatherInfo } from '../../utils/weatherCodes';

const ICON_MAP = {
  sun: { Icon: Sun, cls: 'text-amber-500' },
  'sun-cloud': { Icon: CloudSun, cls: 'text-amber-400' },
  'cloud-sun': { Icon: CloudSun, cls: 'text-amber-400' },
  cloud: { Icon: Cloud, cls: 'text-slate-400' },
  fog: { Icon: CloudFog, cls: 'text-slate-400' },
  drizzle: { Icon: CloudDrizzle, cls: 'text-sky-500' },
  rain: { Icon: CloudRain, cls: 'text-blue-500' },
  'rain-heavy': { Icon: CloudRain, cls: 'text-indigo-500' },
  sleet: { Icon: Snowflake, cls: 'text-cyan-500' },
  snow: { Icon: Snowflake, cls: 'text-sky-300' },
  storm: { Icon: CloudLightning, cls: 'text-violet-500' },
  unknown: { Icon: HelpCircle, cls: 'text-slate-400' },
};

export function WeatherIcon({ code, className = 'h-6 w-6' }) {
  const info = getWeatherInfo(code);
  const entry = ICON_MAP[info.icon] || ICON_MAP.cloud;
  const Icon = entry.Icon;
  return <Icon className={`${entry.cls} ${className}`} aria-label={info.label} />;
}
