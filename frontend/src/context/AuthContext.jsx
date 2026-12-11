import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/client';

const AuthContext = createContext(null);

const ACCESS_KEY = 'evently_access_token';
const REFRESH_KEY = 'evently_refresh_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((payload) => {
    localStorage.setItem(ACCESS_KEY, payload.access);
    if (payload.refresh) {
      localStorage.setItem(REFRESH_KEY, payload.refresh);
    }
    setUser(payload.user);
    return payload.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem(ACCESS_KEY);
    if (!token) {
      setLoading(false);
      return;
    }

    authApi
      .me(token)
      .then((profile) => setUser(profile))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [logout]);

  const login = useCallback(
    async (credentials) => {
      const payload = await authApi.login(credentials);
      return persistSession(payload);
    },
    [persistSession]
  );

  const register = useCallback(
    async (formValues) => {
      const payload = await authApi.register(formValues);
      return persistSession(payload);
    },
    [persistSession]
  );

  const updateUserLocal = useCallback((updatedProfile) => {
    setUser(updatedProfile);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUserLocal }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
