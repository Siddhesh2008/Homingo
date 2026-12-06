import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserPreferences, UserSettings } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  preferences: UserPreferences | null;
  settings: UserSettings | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  signup: (email: string, pass: string, name: string) => Promise<void>;
  logout: () => void;
  refreshUserData: () => Promise<void>;
  updatePreferencesState: (pref: UserPreferences) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('c3_theme') === 'dark';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('c3_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const toggleDarkMode = () => {
    setDarkMode(prev => !prev);
  };

  const refreshUserData = async () => {
    try {
      const data = await api.getProfile();
      setUser(data.user);
      setPreferences(data.preferences);
      setSettings(data.settings);
    } catch (err) {
      console.warn('Failed to refresh user data:', err);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const token = localStorage.getItem('c3_auth_token');
        if (token) {
          try {
            const data = await api.getProfile();
            if (isMounted) {
              setUser(data.user);
              setPreferences(data.preferences);
              setSettings(data.settings);
            }
          } catch (profileErr) {
            console.warn('Session expired or invalid, clearing token:', profileErr);
            api.removeToken();
            if (isMounted) setUser(null);
          }
        } else {
          if (isMounted) setUser(null);
        }
      } catch (err) {
        console.warn('Initial session check failed:', err);
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.login(email, pass);
    api.setToken(res.token);
    setUser(res.user);
    await refreshUserData();
  };

  const demoLogin = async () => {
    const res = await api.demoLogin();
    api.setToken(res.token);
    setUser(res.user);
    await refreshUserData();
  };

  const signup = async (email: string, pass: string, name: string) => {
    const res = await api.signup(email, pass, name);
    api.setToken(res.token);
    setUser(res.user);
    await refreshUserData();
  };

  const logout = () => {
    api.removeToken();
    setUser(null);
    setPreferences(null);
    setSettings(null);
  };

  const updatePreferencesState = (newPref: UserPreferences) => {
    setPreferences(newPref);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        preferences,
        settings,
        isLoading,
        login,
        demoLogin,
        signup,
        logout,
        refreshUserData,
        updatePreferencesState,
        darkMode,
        toggleDarkMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
