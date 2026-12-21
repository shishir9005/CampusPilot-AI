import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { readTokens, saveTokens } from '../services/apiClient';
import { authService } from '../services/domainServices';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readTokens()?.user || null);
  const [loading, setLoading] = useState(Boolean(readTokens()?.access));

  const hydrateUser = useCallback(async () => {
    const tokens = readTokens();
    if (!tokens?.access) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authService.me();
      setUser(me);
      saveTokens({ ...tokens, user: me });
    } catch {
      setUser(null);
      saveTokens(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateUser();
    const onForceLogout = () => {
      setUser(null);
      saveTokens(null);
    };
    window.addEventListener('issp:logout', onForceLogout);
    return () => window.removeEventListener('issp:logout', onForceLogout);
  }, [hydrateUser]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    saveTokens({ access: data.access, refresh: data.refresh, user: data.user });
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    saveTokens({ access: data.access, refresh: data.refresh, user: data.user });
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    const tokens = readTokens();
    if (tokens?.refresh) {
      try {
        await authService.logout(tokens.refresh);
      } catch {
        // Proceed with local cleanup even if token already expired
      }
    }
    saveTokens(null);
    setUser(null);
  };

  const refreshProfile = async () => {
    const me = await authService.me();
    const tokens = readTokens();
    if (tokens) saveTokens({ ...tokens, user: me });
    setUser(me);
    return me;
  };

  const isAdmin = Boolean(user && (user.role === 'ADMIN' || user.is_staff));
  const isStudent = Boolean(user && !isAdmin);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin,
        isStudent,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
