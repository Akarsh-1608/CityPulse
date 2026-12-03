import { History, Trash2, MapPin, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCity } from '../context/CityContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { formatRelativeTime } from '../utils/formatters';

export function SearchHistoryPage() {
  const { recentSearches, selectCity, removeHistoryItem, clearHistory } = useCity();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleClear = async () => {
    try {
      await clearHistory();
      addToast({ type: 'success', title: 'History cleared', message: 'Your search history was cleared.' });
    } catch (err) {
      addToast({ type: 'error', title: 'Clear failed', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Search History
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Recently explored cities across CityPulse
          </p>
        </div>

        {recentSearches.length > 0 && (
          <button type="button" onClick={handleClear} className="cp-btn-secondary text-xs text-rose-600">
            <Trash2 className="h-3.5 w-3.5" /> Clear History
          </button>
        )}
      </div>

      <Card>
        {recentSearches.length === 0 ? (
          <EmptyState
            icon={History}
            title="No search history"
            description="Cities you search in the global search bar will appear here for one-click access."
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentSearches.map((item, idx) => (
              <div
                key={item._id || `${item.name}-${idx}`}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-brand-600 dark:text-brand-400">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.name}
                      {item.country ? `, ${item.country}` : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      {Number(item.latitude).toFixed(2)}°, {Number(item.longitude).toFixed(2)}° ·{' '}
                      {formatRelativeTime(item.searchedAt || item.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      selectCity(item, { recordHistory: false });
                      navigate('/');
                    }}
                    className="cp-btn-secondary text-xs"
                  >
                    Inspect <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeHistoryItem(item)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
