import {
  LayoutDashboard,
  CloudSun,
  Wind,
  MapPin,
  Compass,
  GitCompare,
  BarChart3,
  Bot,
  Bell,
  Star,
  History,
  Settings,
} from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/weather', label: 'Weather', icon: CloudSun },
  { to: '/air-quality', label: 'Air Quality', icon: Wind },
  { to: '/map', label: 'Explore Map', icon: MapPin },
  { to: '/travel-planner', label: 'Travel Planner', icon: Compass },
  { to: '/compare', label: 'City Comparison', icon: GitCompare },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/favorites', label: 'Favorites', icon: Star },
  { to: '/history', label: 'Search History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];
