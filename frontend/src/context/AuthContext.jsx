/**
 * AuthContext.jsx — Global Authentication State
 *
 * Provides: { user, token, login, logout, loading }
 *
 * On mount: reads token from localStorage and validates with GET /api/auth/me
 * so refreshing the page keeps you logged in.
 */

import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [token,   setToken]   = useState(() => localStorage.getItem('seatbook_token'));
  const [loading, setLoading] = useState(true);

  /* ── Validate stored token on mount ─────────────────────────── */
  useEffect(() => {
    if (!token) { setLoading(false); return; }

    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          localStorage.removeItem('seatbook_token');
          setToken(null);
        }
      } catch {
        // Network error — keep token, user stays null
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const login = useCallback((newToken, userData) => {
    localStorage.setItem('seatbook_token', newToken);
    setToken(newToken);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('seatbook_token');
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
