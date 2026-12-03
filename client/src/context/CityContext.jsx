import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { weatherService } from '../services/weatherService';
import { userService } from '../services/userService';
import { useAuth } from './AuthContext';

const CityContext = createContext(null);

const DEFAULT_CITY = {
  name: 'London',
  country: 'United Kingdom',
  countryCode: 'GB',
  admin1: 'England',
  latitude: 51.5074,
  longitude: -0.1278,
  timezone: 'Europe/London',
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function CityProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [selectedCity, setSelectedCity] = useState(() =>
    readStorage('citypulse_selected_city', DEFAULT_CITY)
  );
  const [weatherData, setWeatherData] = useState(null);
  const [airQualityData, setAirQualityData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [favorites, setFavorites] = useState(() => readStorage('citypulse_favorites', []));
  const [recentSearches, setRecentSearches] = useState(() =>
    readStorage('citypulse_recent_searches', [])
  );

  const abortRef = useRef(null);

  const fetchCityIntelligence = useCallback(async (city) => {
    if (!city?.latitude || !city?.longitude) return;

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const [weather, aqi] = await Promise.all([
        weatherService.getWeather({
          latitude: city.latitude,
          longitude: city.longitude,
          days: 14,
          pastDays: 5,
          signal: controller.signal,
        }),
        weatherService
          .getAirQuality({
            latitude: city.latitude,
            longitude: city.longitude,
            days: 5,
            signal: controller.signal,
          })
          .catch(() => null),
      ]);

      if (controller.signal.aborted) return;

      setWeatherData(weather);
      setAirQualityData(aqi);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      if (axios.isCancel(err) || err.name === 'CanceledError' || controller.signal.aborted) {
        return;
      }
      setError(err.message || 'Failed to fetch city weather data.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchCityIntelligence(selectedCity);
    return () => {
      abortRef.current?.abort();
    };
  }, [selectedCity, fetchCityIntelligence]);

  // Sync favorites & history when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    Promise.all([
      userService.getFavorites().catch(() => null),
      userService.getSearchHistory().catch(() => null),
    ]).then(([favs, hist]) => {
      if (!active) return;
      if (Array.isArray(favs)) setFavorites(favs);
      if (Array.isArray(hist)) setRecentSearches(hist);
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const selectCity = useCallback(
    async (city, { recordHistory = true } = {}) => {
      if (!city) return;
      const normalized = {
        name: city.name,
        country: city.country || '',
        countryCode: city.countryCode || '',
        admin1: city.admin1 || '',
        latitude: Number(city.latitude),
        longitude: Number(city.longitude),
        timezone: city.timezone || 'auto',
      };
      setSelectedCity(normalized);
      try {
        localStorage.setItem('citypulse_selected_city', JSON.stringify(normalized));
      } catch {
        // ignore
      }

      if (recordHistory) {
        setRecentSearches((prev) => {
          const filtered = prev.filter(
            (item) =>
              !(
                item.name?.toLowerCase() === normalized.name.toLowerCase() &&
                item.country?.toLowerCase() === normalized.country.toLowerCase()
              )
          );
          const next = [{ ...normalized, searchedAt: new Date().toISOString() }, ...filtered].slice(
            0,
            15
          );
          try {
            localStorage.setItem('citypulse_recent_searches', JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });

        if (isAuthenticated) {
          userService
            .recordSearch(normalized)
            .then((saved) => {
              if (saved) {
                setRecentSearches((prev) => {
                  const rest = prev.filter(
                    (item) =>
                      !(
                        item.name?.toLowerCase() === normalized.name.toLowerCase() &&
                        item.country?.toLowerCase() === normalized.country.toLowerCase()
                      )
                  );
                  return [saved, ...rest].slice(0, 25);
                });
              }
            })
            .catch(() => {});
        }
      }
    },
    [isAuthenticated]
  );

  const isFavorite = useCallback(
    (city) => {
      if (!city) return false;
      return favorites.some(
        (f) =>
          Math.abs(Number(f.latitude) - Number(city.latitude)) < 0.05 &&
          Math.abs(Number(f.longitude) - Number(city.longitude)) < 0.05
      );
    },
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (city) => {
      const target = city || selectedCity;
      if (!target) return;

      const existing = favorites.find(
        (f) =>
          Math.abs(Number(f.latitude) - Number(target.latitude)) < 0.05 &&
          Math.abs(Number(f.longitude) - Number(target.longitude)) < 0.05
      );

      if (existing) {
        if (isAuthenticated && existing._id) {
          await userService.removeFavorite(existing._id);
        }
        setFavorites((prev) => {
          const next = prev.filter((f) => f !== existing && f._id !== existing._id);
          try {
            localStorage.setItem('citypulse_favorites', JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        return { action: 'removed', city: target };
      } else {
        let added = { ...target, _localId: Date.now().toString(), createdAt: new Date().toISOString() };
        if (isAuthenticated) {
          added = await userService.addFavorite(target);
        }
        setFavorites((prev) => {
          const next = [added, ...prev];
          try {
            localStorage.setItem('citypulse_favorites', JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        return { action: 'added', city: added };
      }
    },
    [favorites, isAuthenticated, selectedCity]
  );

  const removeHistoryItem = useCallback(
    async (item) => {
      if (isAuthenticated && item._id) {
        await userService.deleteHistoryItem(item._id);
      }
      setRecentSearches((prev) => {
        const next = prev.filter((h) => h !== item && (!item._id || h._id !== item._id));
        try {
          localStorage.setItem('citypulse_recent_searches', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [isAuthenticated]
  );

  const clearHistory = useCallback(async () => {
    if (isAuthenticated) {
      await userService.clearSearchHistory();
    }
    setRecentSearches([]);
    try {
      localStorage.removeItem('citypulse_recent_searches');
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  return (
    <CityContext.Provider
      value={{
        selectedCity,
        selectCity,
        weatherData,
        airQualityData,
        loading,
        error,
        lastUpdated,
        refreshCityData: () => fetchCityIntelligence(selectedCity),
        favorites,
        isFavorite,
        toggleFavorite,
        recentSearches,
        removeHistoryItem,
        clearHistory,
      }}
    >
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  const ctx = useContext(CityContext);
  if (!ctx) throw new Error('useCity must be used within CityProvider');
  return ctx;
}
