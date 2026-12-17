import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, clearTokens, getAccessToken, setTokens } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [academicMeta, setAcademicMeta] = useState({
    jalali_date_str: '',
    active_academic_year: null,
  });
  const [lookups, setLookups] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadLookups = async () => {
    try {
      const data = await api.get('/lookups/');
      setLookups(data);
      setAcademicMeta({
        jalali_date_str: data.jalali_date_str || '',
        active_academic_year: data.active_academic_year || null,
      });
    } catch {
      // Ignore lookup errors on unauthenticated screens
    }
  };

  useEffect(() => {
    async function bootstrap() {
      const token = getAccessToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const me = await api.get('/auth/me/');
        setUser(me.user);
        setAcademicMeta({
          jalali_date_str: me.jalali_date_str || '',
          active_academic_year: me.active_academic_year || null,
        });
        await loadLookups();
      } catch {
        clearTokens();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    bootstrap();
  }, []);

  const login = async (email, password) => {
    const data = await api.post('/auth/login/', { email, password }, { skipAuth: true });
    setTokens(data.access, data.refresh);
    setUser(data.user);
    setAcademicMeta({
      jalali_date_str: data.jalali_date_str || '',
      active_academic_year: data.active_academic_year || null,
    });
    await loadLookups();
    return data.user;
  };

  const logout = () => {
    clearTokens();
    setUser(null);
    setLookups(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        academicMeta,
        lookups,
        reloadLookups: loadLookups,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
