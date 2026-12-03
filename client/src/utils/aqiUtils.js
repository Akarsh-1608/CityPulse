export function getAqiCategory(aqi) {
  if (aqi === null || aqi === undefined || Number.isNaN(Number(aqi))) {
    return {
      label: 'Unavailable',
      level: 'unknown',
      badgeClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
      textClass: 'text-slate-500',
      barColor: '#94a3b8',
      advice: 'Air quality measurement is currently unavailable for this location.',
    };
  }
  const val = Number(aqi);
  if (val <= 50) {
    return {
      label: 'Good',
      level: 'good',
      badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
      textClass: 'text-emerald-600 dark:text-emerald-400',
      barColor: '#10b981',
      advice: 'Air quality is satisfactory and poses little or no health risk. Ideal for outdoor activities.',
    };
  }
  if (val <= 100) {
    return {
      label: 'Moderate',
      level: 'moderate',
      badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      textClass: 'text-amber-600 dark:text-amber-400',
      barColor: '#f59e0b',
      advice: 'Air quality is acceptable. Unusually sensitive individuals should consider limiting prolonged outdoor exertion.',
    };
  }
  if (val <= 150) {
    return {
      label: 'Unhealthy for Sensitive Groups',
      level: 'sensitive',
      badgeClass: 'bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
      textClass: 'text-orange-600 dark:text-orange-400',
      barColor: '#f97316',
      advice: 'People with respiratory or heart conditions, children, and older adults should reduce prolonged outdoor exertion.',
    };
  }
  if (val <= 200) {
    return {
      label: 'Unhealthy',
      level: 'unhealthy',
      badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
      textClass: 'text-rose-600 dark:text-rose-400',
      barColor: '#ef4444',
      advice: 'Everyone may begin to experience health effects. Limit outdoor activities and keep windows closed if possible.',
    };
  }
  if (val <= 300) {
    return {
      label: 'Very Unhealthy',
      level: 'very-unhealthy',
      badgeClass: 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
      textClass: 'text-purple-600 dark:text-purple-400',
      barColor: '#a855f7',
      advice: 'Health alert: everyone may experience more serious health effects. Avoid outdoor physical activities.',
    };
  }
  return {
    label: 'Hazardous',
    level: 'hazardous',
    badgeClass: 'bg-red-100 text-red-900 border border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-800',
    textClass: 'text-red-700 dark:text-red-400',
    barColor: '#991b1b',
    advice: 'Health warning of emergency conditions. Remain indoors and use air filtration if available.',
  };
}

export const POLLUTANT_META = [
  { key: 'pm2_5', label: 'PM2.5', name: 'Fine Particulate Matter', unit: 'µg/m³', threshold: 15 },
  { key: 'pm10', label: 'PM10', name: 'Coarse Particulate Matter', unit: 'µg/m³', threshold: 45 },
  { key: 'ozone', label: 'O₃', name: 'Ground-level Ozone', unit: 'µg/m³', threshold: 100 },
  { key: 'nitrogen_dioxide', label: 'NO₂', name: 'Nitrogen Dioxide', unit: 'µg/m³', threshold: 25 },
  { key: 'sulphur_dioxide', label: 'SO₂', name: 'Sulphur Dioxide', unit: 'µg/m³', threshold: 40 },
  { key: 'carbon_monoxide', label: 'CO', name: 'Carbon Monoxide', unit: 'µg/m³', threshold: 4000 },
];
