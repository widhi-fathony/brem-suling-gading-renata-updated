import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('brem_token')));
  useEffect(() => {
    if (!localStorage.getItem('brem_token')) return;
    api('/auth/me').then((data) => setUser(data.user)).catch(() => localStorage.removeItem('brem_token')).finally(() => setLoading(false));
  }, []);
  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    localStorage.setItem('brem_token', data.token); setUser(data.user); return data.user;
  }
  async function register(values) { return api('/auth/register', { method: 'POST', body: JSON.stringify(values) }); }
  function logout() { localStorage.removeItem('brem_token'); setUser(null); }
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
