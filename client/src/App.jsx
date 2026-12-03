import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { NotificationProvider } from './context/NotificationContext';
import { AppLayout } from './layouts/AppLayout';
import { DashboardSkeleton } from './components/common/Skeleton';
import { DashboardPage } from './pages/DashboardPage';
import { WeatherPage } from './pages/WeatherPage';
import { AirQualityPage } from './pages/AirQualityPage';

// Code-split larger interactive modules
const ExploreMapPage = lazy(() =>
  import('./pages/ExploreMapPage').then((m) => ({ default: m.ExploreMapPage }))
);
const TravelPlannerPage = lazy(() =>
  import('./pages/TravelPlannerPage').then((m) => ({ default: m.TravelPlannerPage }))
);
const ComparisonPage = lazy(() =>
  import('./pages/ComparisonPage').then((m) => ({ default: m.ComparisonPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const AIAssistantPage = lazy(() =>
  import('./pages/AIAssistantPage').then((m) => ({ default: m.AIAssistantPage }))
);
const AlertsPage = lazy(() =>
  import('./pages/AlertsPage').then((m) => ({ default: m.AlertsPage }))
);
const FavoritesPage = lazy(() =>
  import('./pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage }))
);
const SearchHistoryPage = lazy(() =>
  import('./pages/SearchHistoryPage').then((m) => ({ default: m.SearchHistoryPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);

function LazyRoute({ children }) {
  return <Suspense fallback={<DashboardSkeleton />}>{children}</Suspense>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/weather" element={<WeatherPage />} />
        <Route path="/air-quality" element={<AirQualityPage />} />
        <Route path="/map" element={<LazyRoute><ExploreMapPage /></LazyRoute>} />
        <Route path="/travel-planner" element={<LazyRoute><TravelPlannerPage /></LazyRoute>} />
        <Route path="/compare" element={<LazyRoute><ComparisonPage /></LazyRoute>} />
        <Route path="/analytics" element={<LazyRoute><AnalyticsPage /></LazyRoute>} />
        <Route path="/assistant" element={<LazyRoute><AIAssistantPage /></LazyRoute>} />
        <Route path="/alerts" element={<LazyRoute><AlertsPage /></LazyRoute>} />
        <Route path="/favorites" element={<LazyRoute><FavoritesPage /></LazyRoute>} />
        <Route path="/history" element={<LazyRoute><SearchHistoryPage /></LazyRoute>} />
        <Route path="/settings" element={<LazyRoute><SettingsPage /></LazyRoute>} />
        <Route path="/auth" element={<LazyRoute><AuthPage /></LazyRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CityProvider>
            <NotificationProvider>
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
            </NotificationProvider>
          </CityProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
