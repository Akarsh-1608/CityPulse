import { useState, useCallback } from 'react';

export function useGeolocation() {
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const requestLocation = useCallback(() => {
    if (!navigator?.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return Promise.reject(new Error('Geolocation unsupported'));
    }
    setLoading(true);
    setError(null);

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          };
          setCoords(next);
          setLoading(false);
          resolve(next);
        },
        (err) => {
          let message = 'Unable to determine your location.';
          if (err.code === err.PERMISSION_DENIED) {
            message = 'Location permission was denied. Enable browser location access to use your current position.';
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            message = 'Location information is currently unavailable.';
          } else if (err.code === err.TIMEOUT) {
            message = 'Location request timed out.';
          }
          setError(message);
          setLoading(false);
          reject(new Error(message));
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
      );
    });
  }, []);

  return { coords, loading, error, requestLocation };
}
