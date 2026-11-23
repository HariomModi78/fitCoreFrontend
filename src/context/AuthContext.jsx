import React, { createContext, useContext, useState, useEffect } from 'react';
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
  const [token, setToken] = useState(() => localStorage.getItem('fitcore_token'));
  const [isLoading, setIsLoading] = useState(true);

  // Authenticate only if a real token exists in localStorage
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (token) {
          const res = await apiClient.get('/auth/me');
          if (res.success && res.data) {
            setUser(res.data.user);
            setGym(res.data.activeGym);
            localStorage.setItem('fitcore_user', JSON.stringify(res.data.user));
            if (res.data.activeGym) {
              localStorage.setItem('fitcore_gym', JSON.stringify(res.data.activeGym));
              localStorage.setItem('fitcore_gym_id', res.data.activeGym._id);
            }
          }
        }
      } catch (err) {
        console.error('Session validation error:', err);
        localStorage.removeItem('fitcore_token');
        localStorage.removeItem('fitcore_user');
        localStorage.removeItem('fitcore_gym');
        localStorage.removeItem('fitcore_gym_id');
        setUser(null);
        setGym(null);
        setToken(null);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [token]);

  const login = async (email, password) => {
    const res = await apiClient.post('/auth/login', { email, password });
    if (res.success && res.data) {
      setUser(res.data.user);
      setGym(res.data.activeGym);
      setToken(res.data.token);
      localStorage.setItem('fitcore_token', res.data.token);
      localStorage.setItem('fitcore_user', JSON.stringify(res.data.user));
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
      setUser(res.data.user);
      setGym(res.data.gym);
      setToken(res.data.token);
      localStorage.setItem('fitcore_token', res.data.token);
      localStorage.setItem('fitcore_user', JSON.stringify(res.data.user));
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
    }
  };

  const logout = () => {
    localStorage.removeItem('fitcore_token');
    localStorage.removeItem('fitcore_user');
    localStorage.removeItem('fitcore_gym');
    localStorage.removeItem('fitcore_gym_id');
    setUser(null);
    setGym(null);
    setToken(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        gym,
        token,
        isLoading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        logout,
        setGym,
        updateGymData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
