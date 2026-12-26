import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';
const Auth = createContext(null);
export const MAIN_SESSION_KEY = 'pc_main_session';
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});
api.interceptors.request.use((c) => {
  const t = localStorage.getItem('pc_token');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('pc_user') || 'null'));
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!localStorage.getItem('pc_token')) return setLoading(false);
    api
      .get('/auth/me')
      .then((r) => setUser(r.data.user))
      .catch(() => {
        localStorage.clear();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);
  const login = async (email, password, branchId) => {
    const r = await api.post('/auth/login', { email, password, ...(branchId ? { branchId } : {}) });
    if (branchId) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(MAIN_SESSION_KEY) || 'null');
        if (!saved?.token || String(saved.branchId) !== String(branchId))
          sessionStorage.removeItem(MAIN_SESSION_KEY);
      } catch {
        sessionStorage.removeItem(MAIN_SESSION_KEY);
      }
    } else {
      sessionStorage.removeItem(MAIN_SESSION_KEY);
    }
    localStorage.setItem('pc_token', r.data.token);
    localStorage.setItem('pc_user', JSON.stringify(r.data.user));
    setUser(r.data.user);
    return r.data.user;
  };
  const returnToMain = async () => {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(MAIN_SESSION_KEY) || 'null');
    } catch {
      throw new Error('The saved Owner session is invalid. Sign in again.');
    }
    if (
      !saved?.token ||
      user?.role !== 'BRANCH' ||
      String(user.branch) !== String(saved.branchId)
    ) {
      throw new Error('No matching Owner session is available. Sign in again.');
    }

    const branchToken = localStorage.getItem('pc_token');
    const branchUser = localStorage.getItem('pc_user');
    localStorage.setItem('pc_token', saved.token);
    try {
      const response = await api.get('/auth/me');
      if (response.data.user.role !== 'OWNER')
        throw new Error('The saved session is not an Owner account. Sign in again.');
      localStorage.setItem('pc_user', JSON.stringify(response.data.user));
      sessionStorage.removeItem(MAIN_SESSION_KEY);
      setUser(response.data.user);
      return response.data.user;
    } catch (error) {
      if (branchToken) localStorage.setItem('pc_token', branchToken);
      else localStorage.removeItem('pc_token');
      if (branchUser) localStorage.setItem('pc_user', branchUser);
      else localStorage.removeItem('pc_user');
      throw error;
    }
  };
  const registerCashier = async (details) => {
    const r = await api.post('/auth/register', details);
    localStorage.setItem('pc_token', r.data.token);
    localStorage.setItem('pc_user', JSON.stringify(r.data.user));
    setUser(r.data.user);
    return r.data.user;
  };
  const logout = () => {
    localStorage.clear();
    sessionStorage.removeItem(MAIN_SESSION_KEY);
    setUser(null);
  };
  return (
    <Auth.Provider value={{ user, login, registerCashier, returnToMain, logout, loading }}>
      {children}
    </Auth.Provider>
  );
}
export const useAuth = () => useContext(Auth);
