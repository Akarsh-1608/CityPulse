import { Menu, Sun, Moon, MapPin } from 'lucide-react';
import { CitySearchInput } from './CitySearchInput';
import { NotificationDropdown } from './NotificationDropdown';
import { UserMenu } from './UserMenu';
import { useTheme } from '../../context/ThemeContext';
import { useCity } from '../../context/CityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function TopNav({ onOpenMobileNav }) {
  const { theme, toggleTheme } = useTheme();
  const { selectedCity, selectCity } = useCity();
  const { settings, updateSettings } = useAuth();
  const { addToast } = useToast();

  const handleToggleUnit = () => {
    const next = settings.tempUnit === 'C' ? 'F' : 'C';
    updateSettings({ tempUnit: next }).catch(() => {});
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <CitySearchInput
          className="w-full max-w-md"
          onSelect={(city) => {
            selectCity(city);
            addToast({
              type: 'info',
              title: 'Active City Updated',
              message: `${city.name}${city.country ? `, ${city.country}` : ''}`,
              duration: 2500,
            });
          }}
        />

        {selectedCity && (
          <div className="hidden xl:flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-brand-500" />
            <span>
              {selectedCity.name}
              {selectedCity.country ? `, ${selectedCity.country}` : ''}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleUnit}
          aria-label="Toggle temperature unit"
          title="Switch °C / °F"
          className="flex h-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          °{settings.tempUnit || 'C'}
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <NotificationDropdown />
        <UserMenu />
      </div>
    </header>
  );
}
