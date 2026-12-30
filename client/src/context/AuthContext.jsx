import React, { useState, useEffect, useRef } from 'react';
import { loginApi, registerApi, logoutApi, refreshApi } from '../services/authService.js';
import { getMeApi } from '../services/userService.js';
import { setAccessToken, getAccessToken } from '../services/api.js';
import { socket } from '../socket/socketClient.js';

import { AuthContext } from './authContextInstance.js';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const initStartedRef = useRef(false);

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  // טעינה ראשונית שקטה - אורח לא מוקפץ בטעינת העמוד
  useEffect(() => {
    const initAuth = async () => {
      try {
        const res = await refreshApi();
        const payload = res?.data?.data || res?.data || res;
        const accessToken = payload?.accessToken;

        if (accessToken) {
          setAccessToken(accessToken);
          const meRes = await getMeApi();
          const userData = meRes?.data?.user || meRes?.data?.data?.user || meRes?.user || meRes?.data || meRes;
          setUser(userData);
        }
      } catch (err) {
        if (
          err?.response?.status === 401 &&
          err?.response?.data?.error?.code === 'TOKEN_EXPIRED'
        ) {
          setUser(null);
          setAccessToken(null);
        } else {
          setUser(null);
          setAccessToken(null);
        }
      } finally {
        setLoading(false);
      }
    };

    if (!initStartedRef.current) {
      initStartedRef.current = true;
      initAuth();
    }

    const handleForceLogout = () => {
      setUser(null);
      setAccessToken(null);
    };
    window.addEventListener('auth:logout', handleForceLogout);
    return () => window.removeEventListener('auth:logout', handleForceLogout);
  }, []);

  const login = async (email, password) => {
    const res = await loginApi(email, password);
    const payload = res?.data?.data || res?.data || res;
    const accessToken = payload?.accessToken || res?.accessToken;
    const userData = payload?.user || payload;

    if (!accessToken || !userData) {
      throw new Error('מבנה תגובת התחברות לא תקין מהשרת');
    }

    setAccessToken(accessToken);
    setUser(userData);
    setIsAuthModalOpen(false);
    return userData;
  };

  const register = async (formData) => {
    const res = await registerApi(formData);
    const payload = res?.data?.data || res?.data || res;
    const accessToken = payload?.accessToken || res?.accessToken;
    const userData = payload?.user || payload;

    if (accessToken && userData) {
      setAccessToken(accessToken);
      setUser(userData);
      setIsAuthModalOpen(false);
    }
    return userData;
  };

  const logout = async () => {
    try {
      await logoutApi();
    } catch (error) {
      console.error('Failed to invalidate the refresh token during logout', error);
    } finally {
      socket.disconnect();
      setAccessToken(null);
      setUser(null);
      setIsAuthModalOpen(false);
    }
  };

  const updateUserState = (updatedUser) => {
    setUser((prevUser) => {
      if (!prevUser) return updatedUser;
      return {
        ...prevUser,
        ...updatedUser,
        hasChannel: updatedUser?.hasChannel ?? prevUser.hasChannel,
        hasBusinessProfile: updatedUser?.hasBusinessProfile ?? prevUser.hasBusinessProfile,
      };
    });
  };

  const value = {
    user,
    accessToken: getAccessToken(),
    loading,
    login,
    register,
    logout,
    updateUserState,
    isAuthenticated: Boolean(user),
    hasChannel: Boolean(user?.hasChannel),
    hasBusinessProfile: Boolean(user?.hasBusinessProfile),
    isAdmin: Boolean(user?.roles?.includes('admin')),
    isAuthModalOpen,
    openAuthModal,
    closeAuthModal,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

