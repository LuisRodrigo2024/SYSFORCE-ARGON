import { useEffect, useState, type ReactNode } from 'react';
import { AuthContext } from './auth-context';
import { AUTH_USER_STORAGE_KEY, IS_HTTP_BACKEND_ENABLED } from '../config/env';
import { getStoredAuthToken, onUnauthorized, setStoredAuthToken } from '../services/api-client';
import { authService } from '../services/auth-service';
import type { AuthUser, UserRole } from '../types/domain';

function readCachedUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: AuthUser | null): void {
  try {
    if (user) localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(AUTH_USER_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredAuthToken());
  const [user, setUser] = useState<AuthUser | null>(() => readCachedUser());
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(IS_HTTP_BACKEND_ENABLED && getStoredAuthToken()),
  );

  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      setToken(null);
      setUser(null);
      writeCachedUser(null);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const currentToken = getStoredAuthToken();
    if (!currentToken || !IS_HTTP_BACKEND_ENABLED) {
      return;
    }
    let cancelled = false;
    authService
      .getMe()
      .then((profile) => {
        if (cancelled) return;
        setUser(profile);
        writeCachedUser(profile);
      })
      .catch(() => {
        if (cancelled) return;
        setStoredAuthToken(null);
        setToken(null);
        setUser(null);
        writeCachedUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function applySession(nextToken: string, nextUser: AuthUser) {
    setStoredAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    writeCachedUser(nextUser);
  }

  async function login(email: string, password: string): Promise<AuthUser> {
    const res = await authService.login(email, password);
    applySession(res.accessToken, res.user);
    return res.user;
  }

  async function register(email: string, fullName: string, password: string): Promise<AuthUser> {
    const res = await authService.register(email, fullName, password);
    applySession(res.accessToken, res.user);
    return res.user;
  }

  function logout() {
    setStoredAuthToken(null);
    setToken(null);
    setUser(null);
    writeCachedUser(null);
  }

  function hasRole(...roles: UserRole[]) {
    return user !== null && roles.includes(user.role);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        login,
        register,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
