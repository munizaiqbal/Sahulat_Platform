import { createContext, useCallback, useContext, useState } from 'react';
import { apiRequest, setMemoryAuthToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [token, setToken] = useState('');

  const applySession = useCallback((nextToken, nextUser, nextProviderProfile = null) => {
    setMemoryAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setProviderProfile(nextProviderProfile);
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      applySession(res.token, res.user, res.providerProfile || null);
      return res;
    },
    [applySession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: payload,
      });
      applySession(res.token, res.user, res.providerProfile || null);
      return res;
    },
    [applySession]
  );

  const refreshMe = useCallback(async () => {
    if (!token) return null;
    const res = await apiRequest('/auth/me');
    setUser(res.user);
    setProviderProfile(res.providerProfile || null);
    return res;
  }, [token]);

  const updateWalletBalanceLocal = useCallback((nextBalance) => {
    setUser((prev) => (prev ? { ...prev, walletBalance: nextBalance } : prev));
  }, []);

  const logout = useCallback(() => {
    setMemoryAuthToken('');
    setToken('');
    setUser(null);
    setProviderProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        providerProfile,
        setProviderProfile,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        refreshMe,
        updateWalletBalanceLocal,
        logout,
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
