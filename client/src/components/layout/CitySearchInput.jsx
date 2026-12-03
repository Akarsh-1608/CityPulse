import { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Loader2, X } from 'lucide-react';
import axios from 'axios';
import { useDebounce } from '../../hooks/useDebounce';
import { weatherService } from '../../services/weatherService';

export function CitySearchInput({
  onSelect,
  placeholder = 'Search any city worldwide...',
  className = '',
  autoFocus = false,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const debouncedQuery = useDebounce(query, 300);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    weatherService
      .searchCities(trimmed, { count: 8, signal: controller.signal })
      .then((list) => {
        if (!controller.signal.aborted) {
          setResults(list);
          setOpen(true);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (axios.isCancel(err) || err.name === 'CanceledError' || controller.signal.aborted) return;
        setError(err.message || 'Search failed');
        setResults([]);
        setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery]);

  const handleChoose = (city) => {
    onSelect?.(city);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length >= 2) setOpen(true);
          }}
          onFocus={() => {
            if (results.length > 0 || error) setOpen(true);
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className="cp-input pl-9 pr-8"
        />
        {loading && (
          <Loader2 className="absolute right-2.5 h-4 w-4 animate-spin text-brand-500" />
        )}
        {!loading && query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setOpen(false);
            }}
            aria-label="Clear search"
            className="absolute right-2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (query.trim().length >= 2) && (
        <div
          role="listbox"
          className="cp-card absolute left-0 right-0 z-40 mt-1.5 max-h-80 overflow-y-auto py-1 shadow-lg"
        >
          {error ? (
            <div className="px-3 py-2.5 text-xs text-rose-600 dark:text-rose-400">{error}</div>
          ) : loading && results.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-slate-500">Searching cities...</div>
          ) : results.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-slate-500">
              No matching cities found for &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            results.map((city, idx) => (
              <button
                key={`${city.id || city.name}-${city.latitude}-${city.longitude}-${idx}`}
                type="button"
                role="option"
                onClick={() => handleChoose(city)}
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-brand-500" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {city.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {[city.admin1, city.country].filter(Boolean).join(', ')}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  {Number(city.latitude).toFixed(2)}, {Number(city.longitude).toFixed(2)}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
