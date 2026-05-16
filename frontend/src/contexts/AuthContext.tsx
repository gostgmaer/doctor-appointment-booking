'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AuthUser } from '../types';
import { getCurrentUser, loginDoctor, refreshAccessToken, registerDoctor } from '../lib/api';

type AuthContextValue = {
  user: AuthUser | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = 'doctor_booking_refresh_token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      const refreshToken = window.localStorage.getItem(STORAGE_KEY);
      if (!refreshToken) {
        setLoading(false);
        return;
      }

      try {
        const refreshed = await refreshAccessToken(refreshToken);
        if (cancelled) return;
        setAccessToken(refreshed.accessToken);
        const profile = await getCurrentUser(refreshed.accessToken);
        if (cancelled) return;
        setUser(profile);
      } catch {
        if (!cancelled) {
          window.localStorage.removeItem(STORAGE_KEY);
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      loading,
      async login(email: string, password: string) {
        const tokens = await loginDoctor(email, password);
        window.localStorage.setItem(STORAGE_KEY, tokens.refreshToken);
        setAccessToken(tokens.accessToken);
        const profile = await getCurrentUser(tokens.accessToken);
        setUser(profile);
      },
      async register(input) {
        await registerDoctor(input);
      },
      logout() {
        window.localStorage.removeItem(STORAGE_KEY);
        setAccessToken(null);
        setUser(null);
      },
    }),
    [accessToken, loading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}