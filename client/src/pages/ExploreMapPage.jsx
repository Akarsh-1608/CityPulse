import { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  Navigation,
  Search,
  Loader2,
  ExternalLink,
  Bookmark,
  CloudSun,
  Wind,
} from 'lucide-react';
import axios from 'axios';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { geoService } from '../services/geoService';
import { userService } from '../services/userService';
import { CityMap } from '../components/map/CityMap';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { haversineDistanceKm, formatDistance } from '../utils/distance';
import { formatTemp } from '../utils/formatters';
import { getWeatherInfo } from '../utils/weatherCodes';
import { getAqiCategory } from '../utils/aqiUtils';

const PLACE_CATEGORIES = [
  { id: 'all', label: 'All Places' },
  { id: 'restaurant', label: 'Restaurants' },
  { id: 'hospital', label: 'Hospitals' },
  { id: 'pharmacy', label: 'Pharmacies' },
  { id: 'park', label: 'Parks' },
  { id: 'tourism', label: 'Attractions' },
  { id: 'hotel', label: 'Hotels' },
  { id: 'university', label: 'Universities' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'transport', label: 'Public Transport' },
  { id: 'atm', label: 'ATM & Services' },
];

export function ExploreMapPage() {
  const { selectedCity, selectCity, weatherData, airQualityData } = useCity();
  const { isAuthenticated, settings } = useAuth();
  const { addToast } = useToast();
  const { coords: userCoords, loading: geoLoading, error: geoError, requestLocation } = useGeolocation();

  const [category, setCategory] = useState('all');
  const [radius, setRadius] = useState(2500);
  const [places, setPlaces] = useState([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);

  const [locationQuery, setLocationQuery] = useState('');
  const [searchingLocation, setSearchingLocation] = useState(false);

  const [showWeatherOverlay, setShowWeatherOverlay] = useState(true);
  const [showAqiOverlay, setShowAqiOverlay] = useState(true);

  const tempUnit = settings?.tempUnit || 'C';
  const unitSystem = settings?.unitSystem || 'metric';

  const loadPlaces = useCallback(async (lat, lon, cat, rad, signal) => {
    setPlacesLoading(true);
    setPlacesError(null);
    try {
      const data = await geoService.getNearbyPlaces({
        latitude: lat,
        longitude: lon,
        category: cat,
        radius: rad,
        signal,
      });
      if (!signal?.aborted) {
        setPlaces(data);
        setSelectedPlace(data[0] || null);
      }
    } catch (err) {
      if (axios.isCancel(err) || err.name === 'CanceledError' || signal?.aborted) return;
      setPlacesError(err.message || 'Unable to load nearby places from Overpass API.');
    } finally {
      if (!signal?.aborted) setPlacesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedCity?.latitude || !selectedCity?.longitude) return;
    const controller = new AbortController();
    loadPlaces(selectedCity.latitude, selectedCity.longitude, category, radius, controller.signal);
    return () => controller.abort();
  }, [selectedCity?.latitude, selectedCity?.longitude, category, radius, loadPlaces]);

  const handleUseMyLocation = async () => {
    try {
      const pos = await requestLocation();
      const rev = await geoService.reverseGeocode(pos).catch(() => null);
      selectCity({
        name: rev?.city || rev?.name || 'My Location',
        country: rev?.country || '',
        latitude: pos.latitude,
        longitude: pos.longitude,
      });
      addToast({ type: 'success', title: 'Location detected', message: 'Centered map on your current position.' });
    } catch (err) {
      addToast({ type: 'error', title: 'Location unavailable', message: err.message });
    }
  };

  const handleSearchLocation = async (e) => {
    e.preventDefault();
    if (!locationQuery.trim()) return;
    setSearchingLocation(true);
    try {
      const matches = await geoService.searchLocation({ query: locationQuery.trim() });
      if (!matches.length) {
        addToast({ type: 'warning', title: 'No results', message: 'No matching location found via Nominatim.' });
      } else {
        const top = matches[0];
        selectCity({
          name: top.name,
          country: top.country || '',
          latitude: top.latitude,
          longitude: top.longitude,
        });
        setLocationQuery('');
      }
    } catch (err) {
      addToast({ type: 'error', title: 'Location search failed', message: err.message });
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleSavePlace = async (place) => {
    if (!isAuthenticated) {
      addToast({ type: 'info', title: 'Sign in required', message: 'Sign in to save places to your account.' });
      return;
    }
    try {
      await userService.savePlace({
        name: place.name,
        category: place.category,
        address: place.address || '',
        latitude: place.latitude,
        longitude: place.longitude,
        cityName: selectedCity.name,
      });
      addToast({ type: 'success', title: 'Place saved', message: `${place.name} saved to your account.` });
    } catch (err) {
      addToast({ type: 'error', title: 'Save failed', message: err.message });
    }
  };

  const weatherSummary = weatherData?.current
    ? `${formatTemp(weatherData.current.temperature_2m, tempUnit)} · ${getWeatherInfo(weatherData.current.weather_code).short}`
    : null;

  const usAqi = airQualityData?.current?.us_aqi;
  const aqiSummary =
    usAqi !== undefined && usAqi !== null
      ? `US AQI ${usAqi} · ${getAqiCategory(usAqi).label}`
      : null;

  const refOrigin = userCoords || selectedCity;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Explore Map — {selectedCity.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Interactive OpenStreetMap explorer with Nominatim geocoding and Overpass nearby services
          </p>
        </div>

        <div className="flex w-full lg:w-auto flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <form onSubmit={handleSearchLocation} className="flex flex-1 sm:flex-initial items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="Search landmark or address..."
                className="cp-input w-full sm:w-56 pl-9"
              />
            </div>
            <button type="submit" disabled={searchingLocation} className="cp-btn-secondary shrink-0">
              {searchingLocation ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Locate'}
            </button>
          </form>

          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={geoLoading}
            className="cp-btn-primary w-full sm:w-auto"
          >
            <Navigation className="h-4 w-4" />
            {geoLoading ? 'Locating...' : 'My Location'}
          </button>
        </div>
      </div>

      {geoError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
          {geoError}
        </div>
      )}

      {/* Filters & Overlays */}
      <div className="cp-card flex flex-col gap-3 p-3 sm:p-4">
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-1 sm:overflow-visible sm:pb-0">
          {PLACE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                category === cat.id
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Radius:</span>
            {[1000, 2500, 5000].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadius(r)}
                className={`rounded-md px-2 py-1 font-medium ${
                  radius === r
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {r / 1000} km
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowWeatherOverlay((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                showWeatherOverlay
                  ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-300'
                  : 'border-slate-200 text-slate-500 dark:border-slate-700'
              }`}
            >
              <CloudSun className="h-3.5 w-3.5" /> Weather Overlay
            </button>
            <button
              type="button"
              onClick={() => setShowAqiOverlay((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                showAqiOverlay
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 text-slate-500 dark:border-slate-700'
              }`}
            >
              <Wind className="h-3.5 w-3.5" /> AQI Overlay
            </button>
          </div>
        </div>
      </div>

      {/* Map + Place Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CityMap
            center={selectedCity}
            cityName={selectedCity.name}
            userCoords={userCoords}
            places={places}
            selectedPlace={selectedPlace}
            onSelectPlace={setSelectedPlace}
            radius={radius}
            showWeatherOverlay={showWeatherOverlay}
            weatherSummary={weatherSummary}
            showAqiOverlay={showAqiOverlay}
            aqiSummary={aqiSummary}
          />
        </div>

        <div className="space-y-4">
          {selectedPlace && (
            <Card title="Selected Place" subtitle={selectedPlace.categoryLabel || selectedPlace.category}>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {selectedPlace.name}
              </h3>
              {selectedPlace.address && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {selectedPlace.address}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone="brand">
                  {formatDistance(
                    haversineDistanceKm(
                      refOrigin.latitude,
                      refOrigin.longitude,
                      selectedPlace.latitude,
                      selectedPlace.longitude
                    ),
                    unitSystem
                  )}{' '}
                  away
                </Badge>
                {selectedPlace.phone && <Badge tone="neutral">{selectedPlace.phone}</Badge>}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={`https://www.openstreetmap.org/directions?from=${refOrigin.latitude},${refOrigin.longitude}&to=${selectedPlace.latitude},${selectedPlace.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="cp-btn-primary text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Directions
                </a>
                <button
                  type="button"
                  onClick={() => handleSavePlace(selectedPlace)}
                  className="cp-btn-secondary text-xs"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  Save Place
                </button>
              </div>
            </Card>
          )}

          <Card
            title={`Nearby Places (${places.length})`}
            subtitle={placesLoading ? 'Querying Overpass API...' : `Within ${(radius / 1000).toFixed(1)} km`}
          >
            {placesLoading ? (
              <div className="flex items-center justify-center py-8 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-500" />
                Loading nearby points of interest...
              </div>
            ) : placesError ? (
              <ErrorState
                title="Unable to fetch nearby places"
                message={placesError}
                onRetry={() => loadPlaces(selectedCity.latitude, selectedCity.longitude, category, radius)}
              />
            ) : places.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="No places found"
                description="Try increasing the search radius or switching to another category."
              />
            ) : (
              <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
                {places.map((p) => {
                  const dist = haversineDistanceKm(
                    refOrigin.latitude,
                    refOrigin.longitude,
                    p.latitude,
                    p.longitude
                  );
                  const active = selectedPlace?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlace(p)}
                      className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-brand-400 bg-brand-50/50 dark:border-brand-700 dark:bg-brand-950/30'
                          : 'border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {p.name}
                        </p>
                        <span className="shrink-0 font-mono text-[11px] text-slate-400">
                          {formatDistance(dist, unitSystem)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] capitalize text-slate-500">
                        {p.categoryLabel || p.category}
                        {p.address ? ` · ${p.address}` : ''}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
