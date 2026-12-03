import { useState, useEffect } from 'react';
import { Star, Trash2, MapPin, ArrowRight, Bookmark } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { weatherService } from '../services/weatherService';
import { userService } from '../services/userService';
import { CitySearchInput } from '../components/layout/CitySearchInput';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { WeatherIcon } from '../components/common/WeatherIcon';
import { formatTemp } from '../utils/formatters';
import { getWeatherInfo } from '../utils/weatherCodes';

export function FavoritesPage() {
  const { favorites, toggleFavorite, selectCity } = useCity();
  const { isAuthenticated, settings } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const tempUnit = settings?.tempUnit || 'C';
  const [cityWeather, setCityWeather] = useState({});
  const [savedPlaces, setSavedPlaces] = useState([]);

  useEffect(() => {
    let active = true;
    favorites.forEach(async (city) => {
      const key = `${city.latitude.toFixed(2)},${city.longitude.toFixed(2)}`;
      if (cityWeather[key]) return;
      const w = await weatherService
        .getWeather({ latitude: city.latitude, longitude: city.longitude, days: 1, pastDays: 0 })
        .catch(() => null);
      if (active && w) {
        setCityWeather((prev) => ({ ...prev, [key]: w.current }));
      }
    });
    return () => {
      active = false;
    };
  }, [favorites, cityWeather]);

  useEffect(() => {
    if (!isAuthenticated) {
      setSavedPlaces([]);
      return;
    }
    userService
      .getSavedPlaces()
      .then(setSavedPlaces)
      .catch(() => {});
  }, [isAuthenticated]);

  const handleAddCity = async (city) => {
    try {
      const res = await toggleFavorite(city);
      addToast({
        type: 'success',
        title: res.action === 'added' ? 'Favorite added' : 'Already favorited',
        message: city.name,
      });
    } catch (err) {
      addToast({ type: 'error', title: 'Action failed', message: err.message });
    }
  };

  const handleRemovePlace = async (id) => {
    try {
      await userService.removeSavedPlace(id);
      setSavedPlaces((prev) => prev.filter((p) => p._id !== id));
      addToast({ type: 'success', title: 'Place removed', message: 'Removed from saved places.' });
    } catch (err) {
      addToast({ type: 'error', title: 'Remove failed', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Favorite Cities &amp; Saved Places
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Quickly switch to your pinned cities or revisit places bookmarked from Explore Map
          </p>
        </div>

        <CitySearchInput
          placeholder="Add city to favorites..."
          className="w-full sm:w-72"
          onSelect={handleAddCity}
        />
      </div>

      <Card title={`Favorite Cities (${favorites.length})`}>
        {favorites.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No favorite cities yet"
            description="Search for a city above or click Save Favorite on the Dashboard."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((city, idx) => {
              const key = `${Number(city.latitude).toFixed(2)},${Number(city.longitude).toFixed(2)}`;
              const cur = cityWeather[key];
              return (
                <div
                  key={city._id || `${key}-${idx}`}
                  className="cp-card-interactive flex flex-col justify-between p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {city.name}
                      </h3>
                      <p className="text-xs text-slate-500">{city.country}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(city)}
                      aria-label={`Remove ${city.name} from favorites`}
                      className="rounded p-1 text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-500" />
                    </button>
                  </div>

                  <div className="my-4 flex items-center justify-between">
                    {cur ? (
                      <>
                        <div className="flex items-center gap-2">
                          <WeatherIcon code={cur.weather_code} className="h-7 w-7" />
                          <span className="text-2xl font-bold">
                            {formatTemp(cur.temperature_2m, tempUnit)}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500">
                          {getWeatherInfo(cur.weather_code).short}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400">Loading live weather...</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      selectCity(city, { recordHistory: false });
                      navigate('/');
                    }}
                    className="cp-btn-secondary w-full text-xs"
                  >
                    Open Dashboard <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card title={`Saved Map Places (${savedPlaces.length})`} subtitle="Bookmarked points of interest">
        {!isAuthenticated ? (
          <p className="text-xs text-slate-500">Sign in to view and manage your saved map places.</p>
        ) : savedPlaces.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No saved places yet"
            description="Open Explore Map and click Save Place on any restaurant, park, hospital, or attraction."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedPlaces.map((place) => (
              <div
                key={place._id}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{place.name}</p>
                  <p className="capitalize text-slate-500">
                    {place.category} {place.cityName ? `· ${place.cityName}` : ''}
                  </p>
                  {place.address && <p className="mt-1 text-slate-400">{place.address}</p>}
                  <button
                    type="button"
                    onClick={() => {
                      selectCity({
                        name: place.cityName || place.name,
                        latitude: place.latitude,
                        longitude: place.longitude,
                      });
                      navigate('/map');
                    }}
                    className="mt-2 inline-flex items-center gap-1 font-medium text-brand-600 dark:text-brand-400"
                  >
                    <MapPin className="h-3 w-3" /> View on map
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemovePlace(place._id)}
                  className="rounded p-1 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
