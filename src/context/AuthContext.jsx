import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/apiClient';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('fitcore_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [gym, setGym] = useState(() => {
    const saved = localStorage.getItem('fitcore_gym');
    return saved ? JSON.parse(saved) : null;
  });
  const [memberships, setMemberships] = useState(() => {
    const saved = localStorage.getItem('fitcore_memberships');
    return saved ? JSON.parse(saved) : [];
  });
  const [role, setRole] = useState(() => localStorage.getItem('fitcore_role') || 'owner');
  const [permissions, setPermissions] = useState(() => {
    const saved = localStorage.getItem('fitcore_permissions');
    return saved ? JSON.parse(saved) : ['*'];
  });
  const [token, setToken] = useState(() => localStorage.getItem('fitcore_token'));
  const [isLoading, setIsLoading] = useState(true);

  const verifiedTokenRef = useRef(null);

  // Authenticate only if a real token exists in localStorage
  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    // Prevent double verification in React 18 StrictMode development
    if (verifiedTokenRef.current === token) {
      return;
    }
    verifiedTokenRef.current = token;

    const initAuth = async () => {
      try {
        if (token) {
          const res = await apiClient.get('/auth/me');
          if (res.success && res.data) {
            setUser(res.data.user);
            setGym(res.data.activeGym);
            const activeRole = res.data.role || (res.data.user?.isSuperAdmin ? 'owner' : 'staff');
            const activePerms = res.data.permissions || (activeRole === 'owner' ? ['*'] : []);
            setRole(activeRole);
            setPermissions(activePerms);
            if (Array.isArray(res.data.memberships)) {
              setMemberships(res.data.memberships);
              localStorage.setItem('fitcore_memberships', JSON.stringify(res.data.memberships));
            }

            localStorage.setItem('fitcore_user', JSON.stringify(res.data.user));
            localStorage.setItem('fitcore_role', activeRole);
            localStorage.setItem('fitcore_permissions', JSON.stringify(activePerms));
            if (res.data.activeGym) {
              localStorage.setItem('fitcore_gym', JSON.stringify(res.data.activeGym));
              localStorage.setItem('fitcore_gym_id', res.data.activeGym._id);
            }
          }
        }
      } catch (err) {
        console.error('Session validation error:', err);
        // Only clear session on 401 Unauthorized (token expired/invalid)
        if (err.statusCode === 401) {
          localStorage.removeItem('fitcore_token');
          localStorage.removeItem('fitcore_user');
          localStorage.removeItem('fitcore_gym');
          localStorage.removeItem('fitcore_gym_id');
          localStorage.removeItem('fitcore_role');
          localStorage.removeItem('fitcore_permissions');
          setUser(null);
          setGym(null);
          setToken(null);
          setRole('staff');
          setPermissions([]);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [token]);

  useEffect(() => {
    const handleSaasExpired = (event) => {
      const detail = event?.detail;
      setGym((prev) => {
        if (!prev) return prev;
        const updated = {
          ...prev,
          saasStatus: 'expired',
          ...(detail?.saasExpiresAt ? { saasExpiresAt: detail.saasExpiresAt } : {}),
        };
        localStorage.setItem('fitcore_gym', JSON.stringify(updated));
        return updated;
      });
    };
    window.addEventListener('fitcore:saas-expired', handleSaasExpired);
    return () => window.removeEventListener('fitcore:saas-expired', handleSaasExpired);
  }, []);

  const login = async (identifier, password) => {
    const raw = typeof identifier === 'string' ? identifier.trim() : identifier;
    const res = await apiClient.post('/auth/login', {
      identifier: raw,
      email: raw,
      password,
    });
    if (res.success && res.data) {
      const activeRole = res.data.role || 'staff';
      const activePerms = res.data.permissions || (activeRole === 'owner' ? ['*'] : []);

      setUser(res.data.user);
      setGym(res.data.activeGym);
      setToken(res.data.token);
      setRole(activeRole);
      setPermissions(activePerms);
      if (Array.isArray(res.data.memberships)) {
        setMemberships(res.data.memberships);
        localStorage.setItem('fitcore_memberships', JSON.stringify(res.data.memberships));
      }

      localStorage.setItem('fitcore_token', res.data.token);
      localStorage.setItem('fitcore_user', JSON.stringify(res.data.user));
      localStorage.setItem('fitcore_role', activeRole);
      localStorage.setItem('fitcore_permissions', JSON.stringify(activePerms));
      if (res.data.activeGym) {
        localStorage.setItem('fitcore_gym', JSON.stringify(res.data.activeGym));
        localStorage.setItem('fitcore_gym_id', res.data.activeGym._id);
      }
      return res.data;
    }
  };

  const register = async (formData) => {
    const res = await apiClient.post('/auth/register', formData);
    if (res.success && res.data) {
      const activeRole = res.data.role || 'owner';
      const activePerms = res.data.permissions || ['*'];

      setUser(res.data.user);
      setGym(res.data.gym);
      setToken(res.data.token);
      setRole(activeRole);
      setPermissions(activePerms);
      if (Array.isArray(res.data.memberships)) {
        setMemberships(res.data.memberships);
        localStorage.setItem('fitcore_memberships', JSON.stringify(res.data.memberships));
      }

      localStorage.setItem('fitcore_token', res.data.token);
      localStorage.setItem('fitcore_user', JSON.stringify(res.data.user));
      localStorage.setItem('fitcore_role', activeRole);
      localStorage.setItem('fitcore_permissions', JSON.stringify(activePerms));
      if (res.data.gym) {
        localStorage.setItem('fitcore_gym', JSON.stringify(res.data.gym));
        localStorage.setItem('fitcore_gym_id', res.data.gym._id);
      }
      return res.data;
    }
  };

  const updateGymData = (updatedGym) => {
    setGym(updatedGym);
    if (updatedGym) {
      localStorage.setItem('fitcore_gym', JSON.stringify(updatedGym));
      localStorage.setItem('fitcore_gym_id', updatedGym._id);
      setMemberships((prev) => {
        const next = prev.map((m) =>
          m.gym?._id === updatedGym._id ? { ...m, gym: updatedGym } : m
        );
        localStorage.setItem('fitcore_memberships', JSON.stringify(next));
        return next;
      });
    }
  };

  const switchGym = (targetGymId) => {
    const target = memberships.find((m) => m.gym?._id === targetGymId);
    if (!target || !target.gym) return;

    try {
      queryClient.clear();
    } catch (e) {}

    const nextRole = target.role || 'owner';
    const nextPerms = target.permissions || (nextRole === 'owner' ? ['*'] : []);

    setGym(target.gym);
    setRole(nextRole);
    setPermissions(nextPerms);

    localStorage.setItem('fitcore_gym', JSON.stringify(target.gym));
    localStorage.setItem('fitcore_gym_id', target.gym._id);
    localStorage.setItem('fitcore_role', nextRole);
    localStorage.setItem('fitcore_permissions', JSON.stringify(nextPerms));
  };

  const createGymBranch = async (branchPayload) => {
    const res = await apiClient.post('/gyms/branches', branchPayload);
    if (res.success && res.data?.gym) {
      const newGym = res.data.gym;
      const newMembership = res.data.membership || {
        gym: newGym,
        role: 'owner',
        permissions: ['*'],
      };

      const nextMemberships = [...memberships, newMembership];
      setMemberships(nextMemberships);
      localStorage.setItem('fitcore_memberships', JSON.stringify(nextMemberships));

      try {
        queryClient.clear();
      } catch (e) {}

      setGym(newGym);
      setRole('owner');
      setPermissions(newMembership.permissions || ['*']);
      localStorage.setItem('fitcore_gym', JSON.stringify(newGym));
      localStorage.setItem('fitcore_gym_id', newGym._id);
      localStorage.setItem('fitcore_role', 'owner');
      localStorage.setItem('fitcore_permissions', JSON.stringify(newMembership.permissions || ['*']));

      return res.data;
    }
    return res.data;
  };

  const updateUserData = (updatedUser) => {
    setUser(updatedUser);
    if (updatedUser) {
      localStorage.setItem('fitcore_user', JSON.stringify(updatedUser));
    }
  };

  const refreshUser = async () => {
    try {
      const res = await apiClient.get('/auth/me');
      if (res.success && res.data) {
        setUser(res.data.user);
        const activeRole = res.data.role || 'staff';
        const activePerms = res.data.permissions || (activeRole === 'owner' ? ['*'] : []);
        setRole(activeRole);
        setPermissions(activePerms);
        localStorage.setItem('fitcore_user', JSON.stringify(res.data.user));
        localStorage.setItem('fitcore_role', activeRole);
        localStorage.setItem('fitcore_permissions', JSON.stringify(activePerms));
        return res.data.user;
      }
    } catch (e) {
      console.error('Failed to refresh user:', e);
    }
  };

  const queryClient = useQueryClient();

  const logout = async () => {
    try {
      // Invalidate & purge in-memory TanStack query cache to avoid data leakage
      queryClient.clear();
    } catch (e) {}

    try {
      await apiClient.post('/auth/logout');
    } catch (e) {
      // Silent catch if network is offline
    }

    localStorage.removeItem('fitcore_token');
    localStorage.removeItem('fitcore_user');
    localStorage.removeItem('fitcore_gym');
    localStorage.removeItem('fitcore_gym_id');
    localStorage.removeItem('fitcore_memberships');
    localStorage.removeItem('fitcore_role');
    localStorage.removeItem('fitcore_permissions');
    sessionStorage.clear();

    setUser(null);
    setGym(null);
    setMemberships([]);
    setToken(null);
    setRole('staff');
    setPermissions([]);
    window.location.href = '/login';
  };

  // Front-Desk Inactivity Auto-Lock (30-Minute Idle Timeout)
  useEffect(() => {
    if (!token || !user) return;

    let timeoutId;
    const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

    const resetIdleTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        console.warn('[Security]: Session expired due to inactivity. Auto-logging out to protect sensitive gym data.');
        logout();
      }, IDLE_TIMEOUT_MS);
    };

    resetIdleTimer();

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((event) => {
      window.addEventListener(event, resetIdleTimer, { passive: true });
    });

    return () => {
      clearTimeout(timeoutId);
      activityEvents.forEach((event) => {
        window.removeEventListener(event, resetIdleTimer);
      });
    };
  }, [token, user]);

  const isOwner = role === 'owner' || user?.isSuperAdmin === true;

  const hasPermission = (perm) => {
    if (isOwner) return true;
    if (!permissions || !Array.isArray(permissions)) return false;
    return permissions.includes(perm) || permissions.includes('*');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        gym,
        memberships,
        token,
        role,
        permissions,
        isOwner,
        hasPermission,
        isLoading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        logout,
        setGym,
        switchGym,
        createGymBranch,
        updateGymData,
        updateUserData,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
