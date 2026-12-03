import { useState, useEffect } from 'react';
import {
  Bell,
  Plus,
  Trash2,
  Play,
  Power,
  CheckCheck,
  Edit3,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';
import { alertService } from '../services/alertService';
import { CitySearchInput } from '../components/layout/CitySearchInput';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { formatRelativeTime } from '../utils/formatters';

const RULE_TYPES = [
  { id: 'temp_above', label: 'Temperature exceeds threshold (°C)', needsThreshold: true, defaultThreshold: 32 },
  { id: 'rain_prob_above', label: 'Rain probability exceeds threshold (%)', needsThreshold: true, defaultThreshold: 70 },
  { id: 'aqi_above', label: 'US AQI exceeds threshold', needsThreshold: true, defaultThreshold: 120 },
  { id: 'heavy_rainfall', label: 'Heavy rainfall forecast (> 15 mm/day)', needsThreshold: false, defaultThreshold: 15 },
  { id: 'severe_weather', label: 'Severe weather warning (thunderstorm/hail)', needsThreshold: false, defaultThreshold: 95 },
];

export function AlertsPage() {
  const { isAuthenticated, settings, updateSettings } = useAuth();
  const { selectedCity } = useCity();
  const { notifications, fetchNotifications, markRead, markAllRead, triggerBrowserNotification } =
    useNotifications();
  const { addToast } = useToast();

  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [targetCity, setTargetCity] = useState(selectedCity);
  const [ruleType, setRuleType] = useState('temp_above');
  const [threshold, setThreshold] = useState(32);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTargetCity(selectedCity);
  }, [selectedCity]);

  useEffect(() => {
    if (!isAuthenticated) {
      setAlerts([]);
      return;
    }
    setLoading(true);
    alertService
      .listAlerts()
      .then(setAlerts)
      .catch((err) => addToast({ type: 'error', title: 'Could not load alerts', message: err.message }))
      .finally(() => setLoading(false));
  }, [isAuthenticated, addToast]);

  const selectedRuleMeta = RULE_TYPES.find((r) => r.id === ruleType) || RULE_TYPES[0];

  const handleSaveRule = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      addToast({ type: 'info', title: 'Sign in required', message: 'Sign in to create personalized alerts.' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        city: targetCity,
        ruleType,
        threshold: selectedRuleMeta.needsThreshold ? Number(threshold) : selectedRuleMeta.defaultThreshold,
        enabled: true,
      };
      if (editingId) {
        const updated = await alertService.updateAlert(editingId, payload);
        setAlerts((prev) => prev.map((a) => (a._id === editingId ? updated : a)));
        setEditingId(null);
        addToast({ type: 'success', title: 'Alert updated', message: 'Alert rule saved.' });
      } else {
        const created = await alertService.createAlert(payload);
        setAlerts((prev) => [created, ...prev]);
        addToast({ type: 'success', title: 'Alert created', message: `Monitoring ${targetCity.name}.` });
      }
    } catch (err) {
      addToast({ type: 'error', title: 'Failed to save alert', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAlert = async (alert) => {
    try {
      const updated = await alertService.updateAlert(alert._id, { enabled: !alert.enabled });
      setAlerts((prev) => prev.map((a) => (a._id === alert._id ? updated : a)));
    } catch (err) {
      addToast({ type: 'error', title: 'Update failed', message: err.message });
    }
  };

  const handleDeleteAlert = async (id) => {
    try {
      await alertService.deleteAlert(id);
      setAlerts((prev) => prev.filter((a) => a._id !== id));
      addToast({ type: 'success', title: 'Alert deleted', message: 'Rule removed.' });
    } catch (err) {
      addToast({ type: 'error', title: 'Delete failed', message: err.message });
    }
  };

  const handleRunCheck = async () => {
    setEvaluating(true);
    try {
      const res = await alertService.runChecksNow();
      await fetchNotifications();
      const triggered = res?.triggeredCount || 0;
      if (triggered > 0) {
        triggerBrowserNotification(
          'CityPulse Alert Triggered',
          `${triggered} weather/air-quality alert rule(s) matched live conditions.`
        );
      }
      addToast({
        type: 'info',
        title: 'Alert Check Complete',
        message: `${res?.checkedCount || 0} active rule(s) evaluated; ${triggered} new notification(s) created.`,
      });
    } catch (err) {
      addToast({ type: 'error', title: 'Evaluation failed', message: err.message });
    } finally {
      setEvaluating(false);
    }
  };

  const handleToggleBrowserNotifications = async () => {
    if (!settings?.browserNotifications && typeof window !== 'undefined' && 'Notification' in window) {
      const permission = await window.Notification.requestPermission();
      if (permission !== 'granted') {
        addToast({
          type: 'warning',
          title: 'Permission denied',
          message: 'Browser notification permission was not granted.',
        });
        return;
      }
    }
    updateSettings({ browserNotifications: !settings?.browserNotifications })
      .then(() => addToast({ type: 'success', title: 'Preferences updated', message: 'Browser notification preference saved.' }))
      .catch((err) => addToast({ type: 'error', title: 'Update failed', message: err.message }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Personalized Alerts &amp; Notifications
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure weather &amp; air quality rules monitored automatically by background jobs
          </p>
        </div>
        {isAuthenticated && (
          <button
            type="button"
            onClick={handleRunCheck}
            disabled={evaluating}
            className="cp-btn-primary"
          >
            {evaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Run Alert Check Now
          </button>
        )}
      </div>

      {/* Preferences Strip */}
      <Card title="Notification Delivery Preferences" subtitle="Configure how alerts and daily summaries reach you">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
          <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Browser Notifications</p>
              <p className="text-slate-500">Show desktop alerts when open</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings?.browserNotifications)}
              onChange={handleToggleBrowserNotifications}
              className="h-4 w-4 accent-brand-600"
            />
          </label>

          <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Email Notifications</p>
              <p className="text-slate-500">Deliver when SMTP is configured</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings?.emailNotifications)}
              onChange={(e) =>
                updateSettings({ emailNotifications: e.target.checked }).catch(() => {})
              }
              className="h-4 w-4 accent-brand-600"
            />
          </label>

          <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Daily Weather Summary</p>
              <p className="text-slate-500">Daily digest notification</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings?.dailySummary)}
              onChange={(e) =>
                updateSettings({ dailySummary: e.target.checked }).catch(() => {})
              }
              className="h-4 w-4 accent-brand-600"
            />
          </label>
        </div>
      </Card>

      {!isAuthenticated ? (
        <EmptyState
          icon={Bell}
          title="Sign in to configure alert rules"
          description="Alerts and notification delivery logs are tied to your CityPulse user account."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Create / Edit Rule */}
          <Card title={editingId ? 'Edit Alert Rule' : 'Create Alert Rule'} subtitle="Checked periodically against live Open-Meteo telemetry">
            <form onSubmit={handleSaveRule} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium">Target City</label>
                <CitySearchInput
                  placeholder={`Current: ${targetCity?.name || 'Select city'}`}
                  onSelect={setTargetCity}
                />
                {targetCity && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Selected: <span className="font-semibold">{targetCity.name}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Condition</label>
                <select
                  value={ruleType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setRuleType(nextType);
                    const meta = RULE_TYPES.find((r) => r.id === nextType);
                    if (meta) setThreshold(meta.defaultThreshold);
                  }}
                  className="cp-input"
                >
                  {RULE_TYPES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              {selectedRuleMeta.needsThreshold && (
                <div>
                  <label className="mb-1 block text-xs font-medium">Threshold</label>
                  <input
                    type="number"
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                    className="cp-input"
                    required
                  />
                </div>
              )}

              <div className="flex gap-2">
                <button type="submit" disabled={saving} className="cp-btn-primary flex-1">
                  <Plus className="h-4 w-4" />
                  {saving ? 'Saving...' : editingId ? 'Update Rule' : 'Create Alert'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="cp-btn-secondary"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </Card>

          {/* Active Rules */}
          <Card title={`Configured Rules (${alerts.length})`} subtitle="Toggle, edit, or delete rules">
            {loading ? (
              <div className="flex items-center justify-center py-8 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading alerts...
              </div>
            ) : alerts.length === 0 ? (
              <p className="text-xs text-slate-500">No alert rules yet. Create one on the left.</p>
            ) : (
              <div className="space-y-2.5">
                {alerts.map((a) => {
                  const meta = RULE_TYPES.find((r) => r.id === a.ruleType);
                  return (
                    <div
                      key={a._id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {a.city?.name}
                            </span>
                            <Badge tone={a.enabled ? 'emerald' : 'neutral'}>
                              {a.enabled ? 'Active' : 'Paused'}
                            </Badge>
                          </div>
                          <p className="mt-1 text-slate-600 dark:text-slate-400">
                            {meta?.label || a.ruleType}
                            {meta?.needsThreshold ? ` (${a.threshold})` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleAlert(a)}
                            title={a.enabled ? 'Disable' : 'Enable'}
                            className="rounded p-1 text-slate-400 hover:text-brand-600"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(a._id);
                              setTargetCity(a.city);
                              setRuleType(a.ruleType);
                              setThreshold(a.threshold);
                            }}
                            title="Edit"
                            className="rounded p-1 text-slate-400 hover:text-brand-600"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAlert(a._id)}
                            title="Delete"
                            className="rounded p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Alert History */}
          <Card
            title="Alert Delivery History"
            subtitle="Verified triggers & delivery status"
            action={
              notifications.some((n) => !n.read) && (
                <button type="button" onClick={markAllRead} className="cp-btn-ghost text-xs">
                  <CheckCheck className="h-3.5 w-3.5" /> Read all
                </button>
              )
            }
          >
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500">No alert triggers recorded yet.</p>
            ) : (
              <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <div
                    key={n._id}
                    onClick={() => !n.read && markRead(n._id)}
                    className={`rounded-xl border p-3 text-xs cursor-pointer ${
                      !n.read
                        ? 'border-brand-200 bg-brand-50/40 dark:border-brand-800 dark:bg-brand-950/20'
                        : 'border-slate-100 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                        {n.title}
                      </span>
                      <Badge tone={n.deliveryStatus === 'delivered' ? 'emerald' : 'neutral'}>
                        {n.deliveryStatus || 'in-app'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">{n.message}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatRelativeTime(n.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
