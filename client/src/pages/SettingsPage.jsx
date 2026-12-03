import { useState, useEffect } from 'react';
import { Save, User, Sliders, Sun, Moon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/common/Card';

export function SettingsPage() {
  const { user, isAuthenticated, settings, updateProfile, updateSettings } = useAuth();
  const { theme, setTheme } = useTheme();
  const { addToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setBio(user?.bio || '');
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({ name: name.trim(), bio: bio.trim() });
      addToast({ type: 'success', title: 'Profile updated', message: 'Your profile changes have been saved.' });
    } catch (err) {
      addToast({ type: 'error', title: 'Update failed', message: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePrefChange = async (partial) => {
    try {
      await updateSettings(partial);
      addToast({ type: 'success', title: 'Preference saved', message: 'Settings updated.' });
    } catch (err) {
      addToast({ type: 'error', title: 'Save failed', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Settings &amp; Profile
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your profile, measurement units, appearance, and notification preferences
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="User Profile" subtitle="Account details stored in MongoDB">
          {!isAuthenticated ? (
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400">
              <p>You are browsing as a guest. Sign in to sync your profile, favorites, trips, and alerts across sessions.</p>
              <Link to="/auth" className="cp-btn-primary inline-flex">
                <User className="h-4 w-4" /> Sign In or Register
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium">Email</label>
                <input type="email" value={user?.email || ''} disabled className="cp-input opacity-70" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="cp-input"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Home City / Bio</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Optional bio or home region..."
                  className="cp-input"
                />
              </div>
              <button type="submit" disabled={savingProfile} className="cp-btn-primary">
                <Save className="h-4 w-4" />
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </Card>

        <Card title="Units &amp; Appearance" subtitle="Customize how telemetry is rendered across CityPulse">
          <div className="space-y-5 text-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Color Theme</p>
                <p className="text-slate-500">Switch between light and dark interface</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTheme('light');
                    handlePrefChange({ theme: 'light' });
                  }}
                  className={`cp-btn-secondary text-xs ${theme === 'light' ? 'border-brand-500 text-brand-600' : ''}`}
                >
                  <Sun className="h-3.5 w-3.5" /> Light
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTheme('dark');
                    handlePrefChange({ theme: 'dark' });
                  }}
                  className={`cp-btn-secondary text-xs ${theme === 'dark' ? 'border-brand-500 text-brand-400' : ''}`}
                >
                  <Moon className="h-3.5 w-3.5" /> Dark
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Temperature Scale</p>
                <p className="text-slate-500">Celsius (°C) or Fahrenheit (°F)</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['C', 'F'].map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handlePrefChange({ tempUnit: u })}
                    className={`cp-btn-secondary text-xs ${
                      settings?.tempUnit === u ? 'border-brand-500 text-brand-600 dark:text-brand-400' : ''
                    }`}
                  >
                    °{u}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Measurement System</p>
                <p className="text-slate-500">Wind, distance, pressure, and rainfall units</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'metric', label: 'Metric (km/h, mm)' },
                  { id: 'imperial', label: 'Imperial (mph, in)' },
                ].map((sys) => (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => handlePrefChange({ unitSystem: sys.id })}
                    className={`cp-btn-secondary text-xs ${
                      settings?.unitSystem === sys.id ? 'border-brand-500 text-brand-600 dark:text-brand-400' : ''
                    }`}
                  >
                    <Sliders className="h-3 w-3" /> {sys.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
