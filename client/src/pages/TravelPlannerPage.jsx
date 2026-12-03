import { useState, useEffect } from 'react';
import {
  Compass,
  Plus,
  Trash2,
  Calendar,
  MapPin,
  Luggage,
  Sparkles,
  Edit3,
  Check,
  X,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { useToast } from '../context/ToastContext';
import { tripService } from '../services/tripService';
import { weatherService } from '../services/weatherService';
import { geoService } from '../services/geoService';
import { CitySearchInput } from '../components/layout/CitySearchInput';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { WeatherIcon } from '../components/common/WeatherIcon';
import { haversineDistanceKm, formatDistance } from '../utils/distance';
import { formatTemp } from '../utils/formatters';
import { getWeatherInfo } from '../utils/weatherCodes';

function buildPackingAndSuggestions(weather, startDate, endDate) {
  if (!weather?.daily?.time?.length) {
    return {
      packing: ['Travel documents & ID', 'Reusable water bottle', 'Comfortable walking shoes'],
      suggestions: ['Forecast unavailable for selected dates — check closer to departure.'],
    };
  }

  const daily = weather.daily;
  const indices = daily.time
    .map((d, i) => ({ d, i }))
    .filter(({ d }) => (!startDate || d >= startDate) && (!endDate || d <= endDate))
    .map(({ i }) => i);

  const usedIndices = indices.length > 0 ? indices : [0, 1, 2].filter((i) => i < daily.time.length);
  const maxTemps = usedIndices.map((i) => daily.temperature_2m_max?.[i]).filter((v) => v !== undefined);
  const minTemps = usedIndices.map((i) => daily.temperature_2m_min?.[i]).filter((v) => v !== undefined);
  const maxRainProb = Math.max(0, ...usedIndices.map((i) => daily.precipitation_probability_max?.[i] ?? 0));
  const maxUv = Math.max(0, ...usedIndices.map((i) => daily.uv_index_max?.[i] ?? 0));
  const maxWind = Math.max(0, ...usedIndices.map((i) => daily.wind_speed_10m_max?.[i] ?? 0));

  const high = maxTemps.length ? Math.max(...maxTemps) : null;
  const low = minTemps.length ? Math.min(...minTemps) : null;

  const packing = ['Comfortable walking shoes', 'Portable charger', 'Reusable water bottle'];
  const suggestions = [];

  if (maxRainProb >= 40) {
    packing.push('Compact umbrella & waterproof rain jacket');
    suggestions.push(`Rain probability reaches ${maxRainProb}% — schedule indoor museums or cafés on wet days.`);
  } else {
    suggestions.push('Low rain risk in the forecast window — great conditions for walking tours.');
  }

  if (low !== null && low < 10) {
    packing.push('Warm insulated jacket, scarf, and layered sweaters');
    suggestions.push(`Cool mornings/evenings down to ${Math.round(low)}°C — pack thermal layers.`);
  } else if (high !== null && high >= 26) {
    packing.push('Breathable cotton/linen clothing & sunglasses');
    suggestions.push(`Warm afternoons up to ${Math.round(high)}°C — plan outdoor sightseeing early or late afternoon.`);
  } else {
    packing.push('Light jacket or cardigan for evening temperature drops');
  }

  if (maxUv >= 6) {
    packing.push('Broad-spectrum SPF 30+ sunscreen & sun hat');
  }
  if (maxWind >= 30) {
    packing.push('Windbreaker shell');
  }

  return { packing, suggestions };
}

export function TravelPlannerPage() {
  const { isAuthenticated, settings } = useAuth();
  const { selectedCity } = useCity();
  const { addToast } = useToast();

  const tempUnit = settings?.tempUnit || 'C';
  const unitSystem = settings?.unitSystem || 'metric';

  const [trips, setTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d.toISOString().slice(0, 10);
  });
  const [notes, setNotes] = useState('');
  const [destinations, setDestinations] = useState(() => (selectedCity ? [selectedCity] : []));
  const [destDetails, setDestDetails] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setTrips([]);
      return;
    }
    setLoadingTrips(true);
    tripService
      .list()
      .then(setTrips)
      .catch((err) => addToast({ type: 'error', title: 'Could not load itineraries', message: err.message }))
      .finally(() => setLoadingTrips(false));
  }, [isAuthenticated, addToast]);

  // Fetch forecast & top nearby attractions for each destination in the builder
  useEffect(() => {
    let active = true;
    destinations.forEach(async (city) => {
      const key = `${city.name}-${city.latitude.toFixed(2)}-${city.longitude.toFixed(2)}`;
      if (destDetails[key]) return;
      const [weather, attractions] = await Promise.all([
        weatherService
          .getWeather({ latitude: city.latitude, longitude: city.longitude, days: 14, pastDays: 0 })
          .catch(() => null),
        geoService
          .getNearbyPlaces({ latitude: city.latitude, longitude: city.longitude, category: 'tourism', radius: 3500 })
          .catch(() => []),
      ]);
      if (!active) return;
      setDestDetails((prev) => ({
        ...prev,
        [key]: { weather, attractions: attractions.slice(0, 4) },
      }));
    });
    return () => {
      active = false;
    };
  }, [destinations, destDetails]);

  const handleAddDestination = (city) => {
    setDestinations((prev) => [...prev, city]);
  };

  const handleRemoveDestination = (idx) => {
    setDestinations((prev) => prev.filter((_, i) => i !== idx));
  };

  const resetBuilder = () => {
    setEditingId(null);
    setTitle('');
    setNotes('');
    setDestinations(selectedCity ? [selectedCity] : []);
  };

  const handleSaveTrip = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      addToast({ type: 'info', title: 'Sign in required', message: 'Sign in to save travel itineraries to MongoDB.' });
      return;
    }
    if (!title.trim() || destinations.length === 0) {
      addToast({ type: 'warning', title: 'Missing details', message: 'Provide a trip title and at least one city.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        startDate,
        endDate,
        notes: notes.trim(),
        destinations: destinations.map((d, idx) => ({
          name: d.name,
          country: d.country || '',
          latitude: d.latitude,
          longitude: d.longitude,
          order: idx,
        })),
      };

      if (editingId) {
        const updated = await tripService.update(editingId, payload);
        setTrips((prev) => prev.map((t) => (t._id === editingId ? updated : t)));
        addToast({ type: 'success', title: 'Itinerary updated', message: `"${updated.title}" saved.` });
      } else {
        const created = await tripService.create(payload);
        setTrips((prev) => [created, ...prev]);
        addToast({ type: 'success', title: 'Itinerary created', message: `"${created.title}" saved.` });
      }
      resetBuilder();
    } catch (err) {
      addToast({ type: 'error', title: 'Failed to save itinerary', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleEditTrip = (trip) => {
    setEditingId(trip._id);
    setTitle(trip.title);
    setStartDate(trip.startDate ? trip.startDate.slice(0, 10) : '');
    setEndDate(trip.endDate ? trip.endDate.slice(0, 10) : '');
    setNotes(trip.notes || '');
    setDestinations(trip.destinations || []);
  };

  const handleDeleteTrip = async (id) => {
    try {
      await tripService.remove(id);
      setTrips((prev) => prev.filter((t) => t._id !== id));
      if (editingId === id) resetBuilder();
      addToast({ type: 'success', title: 'Itinerary deleted', message: 'Trip removed from your account.' });
    } catch (err) {
      addToast({ type: 'error', title: 'Delete failed', message: err.message });
    }
  };

  // Total route distance across stops
  let totalRouteKm = 0;
  for (let i = 1; i < destinations.length; i += 1) {
    const leg = haversineDistanceKm(
      destinations[i - 1].latitude,
      destinations[i - 1].longitude,
      destinations[i].latitude,
      destinations[i].longitude
    );
    if (leg) totalRouteKm += leg;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Multi-City Travel Planner
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Plan routes, inspect destination forecasts &amp; nearby attractions, and generate weather-aware packing lists
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Itinerary Builder */}
        <Card
          className="lg:col-span-2"
          title={editingId ? 'Edit Travel Itinerary' : 'Create New Itinerary'}
          subtitle={destinations.length > 1 ? `Total route distance: ${formatDistance(totalRouteKm, unitSystem)}` : 'Add 1 or more cities'}
        >
          <form onSubmit={handleSaveTrip} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Trip Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Spring Europe Loop"
                  className="cp-input"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="cp-input"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="cp-input"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Add Destination City
              </label>
              <CitySearchInput placeholder="Search destination to add to route..." onSelect={handleAddDestination} />
            </div>

            {/* Destination Stops */}
            <div className="space-y-3">
              {destinations.map((city, idx) => {
                const key = `${city.name}-${city.latitude.toFixed(2)}-${city.longitude.toFixed(2)}`;
                const details = destDetails[key];
                const cur = details?.weather?.current;
                const advice = buildPackingAndSuggestions(details?.weather, startDate, endDate);
                const legKm =
                  idx > 0
                    ? haversineDistanceKm(
                        destinations[idx - 1].latitude,
                        destinations[idx - 1].longitude,
                        city.latitude,
                        city.longitude
                      )
                    : null;

                return (
                  <div
                    key={`${key}-${idx}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {city.name}
                            {city.country ? `, ${city.country}` : ''}
                          </h4>
                          {legKm !== null && (
                            <p className="text-[11px] text-slate-500">
                              <ArrowRight className="mr-1 inline h-3 w-3" />
                              {formatDistance(legKm, unitSystem)} from {destinations[idx - 1].name}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {cur && (
                          <div className="flex items-center gap-1.5 text-xs font-medium">
                            <WeatherIcon code={cur.weather_code} className="h-4 w-4" />
                            <span>{formatTemp(cur.temperature_2m, tempUnit)}</span>
                            <span className="text-slate-400">({getWeatherInfo(cur.weather_code).short})</span>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveDestination(idx)}
                          aria-label={`Remove ${city.name}`}
                          className="rounded p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                      <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-100 dark:border-slate-800">
                        <p className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                          <Luggage className="h-3.5 w-3.5 text-brand-500" /> Packing List
                        </p>
                        <ul className="mt-1.5 list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-400">
                          {advice.packing.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-100 dark:border-slate-800">
                        <p className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                          <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Nearby Attractions &amp; Tips
                        </p>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">{advice.suggestions[0]}</p>
                        {details?.attractions?.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {details.attractions.map((a) => (
                              <Badge key={a.id} tone="neutral">
                                <MapPin className="h-2.5 w-2.5" /> {a.name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Trip Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Flight numbers, hotel notes, or must-visit spots..."
                className="cp-input"
              />
            </div>

            <div className="flex items-center gap-2">
              <button type="submit" disabled={saving} className="cp-btn-primary">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {editingId ? 'Update Itinerary' : 'Save Itinerary'}
              </button>
              {editingId && (
                <button type="button" onClick={resetBuilder} className="cp-btn-secondary">
                  <X className="h-4 w-4" /> Cancel Edit
                </button>
              )}
            </div>
          </form>
        </Card>

        {/* Saved Itineraries */}
        <Card title="Saved Itineraries" subtitle="Stored persistently in MongoDB">
          {!isAuthenticated ? (
            <EmptyState
              icon={Compass}
              title="Sign in to save trips"
              description="Create an account or sign in to persist your multi-city itineraries across devices."
            />
          ) : loadingTrips ? (
            <div className="flex items-center justify-center py-8 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading trips...
            </div>
          ) : trips.length === 0 ? (
            <EmptyState
              icon={Plus}
              title="No itineraries yet"
              description="Build a multi-city itinerary on the left and save it here."
            />
          ) : (
            <div className="space-y-3">
              {trips.map((trip) => (
                <div
                  key={trip._id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {trip.title}
                      </h4>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="h-3 w-3" />
                        {trip.startDate?.slice(0, 10)} → {trip.endDate?.slice(0, 10)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEditTrip(trip)}
                        aria-label={`Edit ${trip.title}`}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTrip(trip._id)}
                        aria-label={`Delete ${trip.title}`}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {trip.destinations?.map((d, i) => (
                      <Badge key={`${d.name}-${i}`} tone="brand">
                        {d.name}
                      </Badge>
                    ))}
                  </div>
                  {trip.notes && (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{trip.notes}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
