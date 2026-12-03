import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { userService } from '../services/userService';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

const DEFAULT_SETTINGS = {
  tempUnit: 'C',
  unitSystem: 'metric',
  theme: 'light',
  emailNotifications: false,
  browserNotifications: false,
  dailySummary: false,
  defaultCity: null,
};

function readLocalSettings() {
  try {
    const raw = localStorage.getItem('citypulse_settings');
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function AuthProvider({ children }) {
  const { setTheme } = useTheme();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem('citypulse_token');
    } catch {
      return null;
    }
  });
  const [settings, setSettings] = useState(readLocalSettings);
  const [authLoading, setAuthLoading] = useState(Boolean(token));

  const syncSettingsLocal = useCallback((next) => {
    try {
      localStorage.setItem('citypulse_settings', JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const loadSession = useCallback(async () => {
    const currentToken = (() => {
      try {
        return localStorage.getItem('citypulse_token');
      } catch {
        return null;
      }
    })();

    if (!currentToken) {
      setUser(null);
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    try {
      const [profile, userSettings] = await Promise.all([
        userService.getMe(),
        userService.getSettings().catch(() => null),
      ]);
      setUser(profile);
      if (userSettings) {
        const merged = { ...DEFAULT_SETTINGS, ...userSettings };
        setSettings(merged);
        syncSettingsLocal(merged);
        if (merged.theme === 'dark' || merged.theme === 'light') {
          setTheme(merged.theme);
        }
      }
    } catch {
      try {
        localStorage.removeItem('citypulse_token');
      } catch {
        // ignore
      }
      setToken(null);
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [setTheme, syncSettingsLocal]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = useCallback(
    async (credentials) => {
      const data = await userService.login(credentials);
      try {
        localStorage.setItem('citypulse_token', data.token);
      } catch {
        // ignore
      }
      setToken(data.token);
      setUser(data.user);
      if (data.settings) {
        const merged = { ...DEFAULT_SETTINGS, ...data.settings };
        setSettings(merged);
        syncSettingsLocal(merged);
      }
      return data;
    },
    [syncSettingsLocal]
  );

  const register = useCallback(
    async (payload) => {
      const data = await userService.register(payload);
      try {
        localStorage.setItem('citypulse_token', data.token);
      } catch {
        // ignore
      }
      setToken(data.token);
      setUser(data.user);
      if (data.settings) {
        const merged = { ...DEFAULT_SETTINGS, ...data.settings };
        setSettings(merged);
        syncSettingsLocal(merged);
      }
      return data;
    },
    [syncSettingsLocal]
  );

  const logout = useCallback(() => {
    try {
      localStorage.removeItem('citypulse_token');
    } catch {
      // ignore
    }
    setToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const updated = await userService.updateProfile(payload);
    setUser(updated);
    return updated;
  }, []);

  const updateSettings = useCallback(
    async (partial) => {
      const next = { ...settings, ...partial };
      setSettings(next);
      syncSettingsLocal(next);
      if (partial.theme === 'dark' || partial.theme === 'light') {
        setTheme(partial.theme);
      }
      if (user) {
        const saved = await userService.updateSettings(next);
        const merged = { ...DEFAULT_SETTINGS, ...saved };
        setSettings(merged);
        syncSettingsLocal(merged);
        return merged;
      }
      return next;
    },
    [settings, syncSettingsLocal, setTheme, user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        authLoading,
        settings,
        login,
        register,
        logout,
        updateProfile,
        updateSettings,
        refreshUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
