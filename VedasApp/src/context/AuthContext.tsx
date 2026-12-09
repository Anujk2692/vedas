import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {Linking} from 'react-native';
import {api} from '../api/client';
import {useSubscription} from './SubscriptionContext';

export interface AuthUser {
  accountKey: string;
  displayName: string;
  sessionToken: string;
  verified: boolean;
  authProvider?: string;
  avatarUrl?: string;
}

const AUTH_STORAGE_KEY = '@vedas_auth_user';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isLoggedIn: boolean;
  signup: (payload: {
    accountKey: string;
    displayName: string;
    password: string;
    phone?: string;
  }) => Promise<AuthUser>;
  login: (payload: {accountKey: string; password: string}) => Promise<AuthUser>;
  googleLogin: (idToken: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isLoggedIn: false,
  signup: async () => {
    throw new Error('AuthProvider missing');
  },
  login: async () => {
    throw new Error('AuthProvider missing');
  },
  googleLogin: async () => {
    throw new Error('AuthProvider missing');
  },
  logout: async () => {},
});

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const {setAccountKey, refreshStatus} = useSubscription();

  useEffect(() => {
    AsyncStorage.getItem(AUTH_STORAGE_KEY)
      .then(raw => {
        if (raw) {
          const parsed = JSON.parse(raw) as AuthUser;
          if (parsed?.sessionToken && parsed?.accountKey) {
            setUser(parsed);
            setAccountKey(parsed.accountKey);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [setAccountKey]);

  const persistUser = useCallback(
    async (next: AuthUser | null) => {
      setUser(next);
      if (next) {
        await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
        await setAccountKey(next.accountKey);
        refreshStatus(next.accountKey).catch(() => {});
      } else {
        await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      }
    },
    [refreshStatus, setAccountKey],
  );

  useEffect(() => {
    const handleAuthUrl = (url: string | null) => {
      if (!url || !url.startsWith('vedasapp://auth')) {
        return;
      }
      const query = url.split('?')[1] ?? '';
      const params = new URLSearchParams(query);
      const sessionToken = params.get('sessionToken');
      const accountKey = params.get('accountKey');
      if (sessionToken && accountKey) {
        persistUser({
          sessionToken,
          accountKey,
          displayName: params.get('displayName') || accountKey,
          verified: true,
          authProvider: params.get('authProvider') || 'GOOGLE',
        }).catch(() => {});
      }
    };

    Linking.getInitialURL().then(handleAuthUrl).catch(() => {});
    const sub = Linking.addEventListener('url', event => handleAuthUrl(event.url));
    return () => sub.remove();
  }, [persistUser]);

  const signup = useCallback(
    async (payload: {accountKey: string; displayName: string; password: string; phone?: string}) => {
      const res = await api.signup(payload);
      await persistUser(res);
      return res;
    },
    [persistUser],
  );

  const login = useCallback(
    async (payload: {accountKey: string; password: string}) => {
      const res = await api.login(payload);
      await persistUser(res);
      return res;
    },
    [persistUser],
  );

  const googleLogin = useCallback(
    async (idToken: string) => {
      const res = await api.googleLogin(idToken);
      await persistUser(res);
      return res;
    },
    [persistUser],
  );

  const logout = useCallback(async () => {
    await persistUser(null);
  }, [persistUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isLoggedIn: Boolean(user?.sessionToken && user?.accountKey),
        signup,
        login,
        googleLogin,
        logout,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
