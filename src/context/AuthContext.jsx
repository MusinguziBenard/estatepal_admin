import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { login as apiLogin, logout as apiLogout, getMe } from '../api/admin';
import { TOKEN_KEY, USER_KEY } from '../api/config';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY));

  const persist = useCallback((t, u) => {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
    if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_KEY);
    setToken(t);
    setUser(u);
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    getMe()
      .then((u) => {
        if (u.role !== 'admin') {
          persist(null, null);
          return;
        }
        persist(token, u);
      })
      .catch(() => persist(null, null))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const login = async (credentials) => {
    const data = await apiLogin(credentials);
    if (data.needsEmailVerification) {
      throw new Error('Please verify your email first');
    }
    const u = data.user;
    if (!u || u.role !== 'admin') {
      throw new Error('Admin access required. This account is not an admin.');
    }
    persist(data.token, u);
    return u;
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch {
      /* ignore */
    }
    persist(null, null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token && !!user && user.role === 'admin',
        login,
        logout,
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
