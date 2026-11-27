import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { env } from '@/config/env';
import {
  getStorageItem,
  removeStorageItem,
  setStorageItem,
  STORAGE_KEYS,
} from '@/lib/storage';
import { DEFAULT_USER } from '@/mocks';
import {
  setRefreshTokenHandler,
  setUnauthorizedHandler,
} from '@/services/api-client';
import { laravelAuthAdapter } from '@/services/laravel-auth-adapter';
import { AuthContext } from './auth-context';

export const DEMO_RBAC_PROFILES = {
  superadmin: {
    roles: ['superadmin'],
    permissions: ['*'],
  },
  operator: {
    roles: ['operator'],
    permissions: [
      'documents.view',
      'documents.create',
      'documents.update',
      'documents.submit',
      'documents.export',
    ],
  },
  verifikator: {
    roles: ['verifikator'],
    permissions: [
      'documents.view',
      'documents.verify',
      'documents.reject',
      'documents.export',
    ],
  },
  approver: {
    roles: ['approver'],
    permissions: [
      'documents.view',
      'documents.approve',
      'documents.reject',
      'documents.export',
    ],
  },
  auditor: {
    roles: ['auditor'],
    permissions: ['documents.view', 'documents.export'],
  },
};

function normalizeStringList(items) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => (typeof item === 'string' ? item : item?.name || item?.slug))
    .filter(Boolean);
}

/**
 * Pluggable global AuthProvider with RBAC, single-flight 401 refresh wiring,
 * and cross-tab session synchronization.
 *
 * Automatically uses `laravelAuthAdapter` when `VITE_AUTH_MODE=laravel`,
 * or built-in demo mode when `VITE_AUTH_MODE=demo`.
 */
export function AuthProvider({ children, adapter: adapterProp }) {
  const queryClient = useQueryClient();
  const activeAdapter =
    adapterProp !== undefined
      ? adapterProp
      : env.authMode === 'laravel'
        ? laravelAuthAdapter
        : null;

  const [loading, setLoading] = useState(false);
  const [auth, setAuth] = useState(() =>
    getStorageItem(STORAGE_KEYS.AUTH_SESSION),
  );
  const [user, setUser] = useState(() => {
    const stored = getStorageItem(STORAGE_KEYS.AUTH_SESSION);
    if (stored?.user) return stored.user;
    if (stored?.access_token) {
      return {
        ...DEFAULT_USER,
        email: 'demo@kt.com',
        ...DEMO_RBAC_PROFILES.superadmin,
      };
    }
    return undefined;
  });

  const saveAuth = useCallback((nextAuth) => {
    setAuth(nextAuth);
    if (nextAuth) {
      setStorageItem(STORAGE_KEYS.AUTH_SESSION, nextAuth);
    } else {
      removeStorageItem(STORAGE_KEYS.AUTH_SESSION);
    }
  }, []);

  const logout = useCallback(() => {
    activeAdapter?.logout?.();
    saveAuth(undefined);
    setUser(undefined);
    queryClient.clear();
  }, [activeAdapter, saveAuth, queryClient]);

  // Wire apiClient 401 refresh & unauthorized handlers
  useEffect(() => {
    if (activeAdapter?.refresh) {
      setRefreshTokenHandler(async () => {
        const refreshed = await activeAdapter.refresh();
        if (!refreshed?.access_token) return null;
        const current = getStorageItem(STORAGE_KEYS.AUTH_SESSION) || {};
        const nextSession = {
          ...current,
          access_token: refreshed.access_token,
          token_type: refreshed.token_type || current.token_type || 'Bearer',
          expires_at: refreshed.expires_at ?? current.expires_at ?? null,
          user: refreshed.user || current.user,
        };
        saveAuth(nextSession);
        if (refreshed.user) setUser(refreshed.user);
        return refreshed.access_token;
      });
    } else {
      setRefreshTokenHandler(null);
    }

    setUnauthorizedHandler(() => {
      saveAuth(undefined);
      setUser(undefined);
      queryClient.clear();
    });

    return () => {
      setRefreshTokenHandler(null);
      setUnauthorizedHandler(null);
    };
  }, [activeAdapter, saveAuth, queryClient]);

  // Cross-tab logout & session synchronization via StorageEvent
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEYS.AUTH_SESSION) return;
      if (!event.newValue) {
        setAuth(undefined);
        setUser(undefined);
        queryClient.clear();
        return;
      }
      try {
        const parsed = JSON.parse(event.newValue);
        setAuth(parsed);
        setUser(parsed?.user);
      } catch {
        setAuth(undefined);
        setUser(undefined);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [queryClient]);

  // Auto-verify existing session with Laravel /auth/me on mount
  useEffect(() => {
    if (!activeAdapter?.verify || !auth?.access_token) return;
    let cancelled = false;

    activeAdapter
      .verify(auth)
      .then((verifiedUser) => {
        if (cancelled || !verifiedUser) return;
        setUser(verifiedUser);
        const current = getStorageItem(STORAGE_KEYS.AUTH_SESSION);
        if (current) {
          setStorageItem(STORAGE_KEYS.AUTH_SESSION, {
            ...current,
            user: verifiedUser,
          });
        }
      })
      .catch(() => {
        // 401 handled centrally by apiClient unauthorizedHandler
      });

    return () => {
      cancelled = true;
    };
    // Run only when adapter changes or token appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAdapter, auth?.access_token]);

  const login = useCallback(
    async (email, password) => {
      setLoading(true);
      try {
        if (activeAdapter?.login) {
          const result = await activeAdapter.login(email, password);
          saveAuth({ ...result.auth, user: result.user });
          setUser(result.user);
          return result.user;
        }

        // Built-in demo login (used when VITE_AUTH_MODE=demo)
        await new Promise((r) => setTimeout(r, 300));
        if (!email?.trim() || !password) {
          throw new Error('Email and password are required.');
        }

        const nextUser = {
          ...DEFAULT_USER,
          email,
          name:
            email === 'demo@kt.com' ? DEFAULT_USER.name : email.split('@')[0],
          ...DEMO_RBAC_PROFILES.superadmin,
        };
        const session = {
          access_token: `demo-token-${Date.now()}`,
          user: nextUser,
        };
        saveAuth(session);
        setUser(nextUser);
        return nextUser;
      } finally {
        setLoading(false);
      }
    },
    [activeAdapter, saveAuth],
  );

  const register = useCallback(
    async ({ email, password, firstName, lastName }) => {
      setLoading(true);
      try {
        if (activeAdapter?.register) {
          await activeAdapter.register({
            email,
            password,
            firstName,
            lastName,
          });
          return;
        }
        await new Promise((r) => setTimeout(r, 300));
      } finally {
        setLoading(false);
      }
    },
    [activeAdapter],
  );

  const requestPasswordReset = useCallback(
    async (email) => {
      setLoading(true);
      try {
        if (activeAdapter?.requestPasswordReset) {
          await activeAdapter.requestPasswordReset(email);
          return;
        }
        await new Promise((r) => setTimeout(r, 300));
      } finally {
        setLoading(false);
      }
    },
    [activeAdapter],
  );

  const resetPassword = useCallback(
    async (password, token, email) => {
      setLoading(true);
      try {
        if (activeAdapter?.resetPassword) {
          await activeAdapter.resetPassword(password, token, email);
          return;
        }
        await new Promise((r) => setTimeout(r, 300));
      } finally {
        setLoading(false);
      }
    },
    [activeAdapter],
  );

  const verify = useCallback(async () => {
    if (activeAdapter?.verify) {
      const current = await activeAdapter.verify(auth);
      setUser(current || undefined);
      return current;
    }
    return user;
  }, [activeAdapter, auth, user]);

  /**
   * Demo helper to preview RBAC behavior across enterprise roles
   * (superadmin, operator, verifikator, approver, auditor).
   */
  const switchDemoRole = useCallback(
    (roleKey) => {
      const profile = DEMO_RBAC_PROFILES[roleKey];
      if (!profile) return;
      const nextUser = {
        ...(user || { ...DEFAULT_USER, email: 'demo@kt.com' }),
        roles: profile.roles,
        permissions: profile.permissions,
      };
      setUser(nextUser);
      if (auth?.access_token) {
        saveAuth({ ...auth, user: nextUser });
      }
    },
    [auth, saveAuth, user],
  );

  const roles = useMemo(() => {
    const normalized = normalizeStringList(user?.roles);
    if (normalized.length > 0) return normalized;
    // In demo mode (including legacy stored demo sessions without roles), default to superadmin
    if (!activeAdapter) {
      return DEMO_RBAC_PROFILES.superadmin.roles;
    }
    return [];
  }, [user, activeAdapter]);

  const permissions = useMemo(() => {
    const normalized = normalizeStringList(user?.permissions);
    if (normalized.length > 0) return normalized;
    if (!activeAdapter) {
      return DEMO_RBAC_PROFILES.superadmin.permissions;
    }
    return [];
  }, [user, activeAdapter]);

  const hasRole = useCallback(
    (required, { mode = 'any' } = {}) => {
      const list = Array.isArray(required) ? required : [required];
      const normalized = list.filter(Boolean);
      if (normalized.length === 0) return true;
      if (roles.includes('superadmin')) return true;
      return mode === 'all'
        ? normalized.every((r) => roles.includes(r))
        : normalized.some((r) => roles.includes(r));
    },
    [roles],
  );

  const hasPermission = useCallback(
    (required, { mode = 'any' } = {}) => {
      const list = Array.isArray(required) ? required : [required];
      const normalized = list.filter(Boolean);
      if (normalized.length === 0) return true;
      if (permissions.includes('*') || roles.includes('superadmin')) return true;
      return mode === 'all'
        ? normalized.every((p) => permissions.includes(p))
        : normalized.some((p) => permissions.includes(p));
    },
    [permissions, roles],
  );

  const value = useMemo(
    () => ({
      loading,
      auth,
      user,
      roles,
      permissions,
      isAuthenticated: Boolean(auth?.access_token),
      authMode: activeAdapter ? 'adapter' : 'demo',
      hasRole,
      hasPermission,
      saveAuth,
      setUser,
      switchDemoRole,
      login,
      register,
      requestPasswordReset,
      resetPassword,
      verify,
      logout,
    }),
    [
      loading,
      auth,
      user,
      roles,
      permissions,
      activeAdapter,
      hasRole,
      hasPermission,
      saveAuth,
      switchDemoRole,
      login,
      register,
      requestPasswordReset,
      resetPassword,
      verify,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
