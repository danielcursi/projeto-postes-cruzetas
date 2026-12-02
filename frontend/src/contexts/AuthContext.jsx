import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as authService from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      if ([401, 403].includes(error.status)) setUser(null);
      return null;
    } finally {
      setStatus('ready');
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener('pc:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('pc:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    const result = await authService.login(credentials);
    setUser(result.data);
    setStatus('ready');
    return result.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setStatus('ready');
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      loading: status === 'loading',
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      canViewReports: user?.role === 'ADMIN' || Boolean(user?.canViewReports),
      canExportReports: user?.role === 'ADMIN' || Boolean(user?.canExportReports),
      login,
      logout,
      refreshUser,
    }),
    [login, logout, refreshUser, status, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return context;
}
