import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginApi, registerApi, logoutApi, refreshApi } from '../services/authService.js';
import { getMeApi } from '../services/userService.js';
import { setAccessToken, getAccessToken } from '../services/api.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // טעינה ראשונית וחידוש טוקן שקט
  useEffect(() => {
    const initAuth = async () => {
      try {
        const { accessToken } = await refreshApi();
        setAccessToken(accessToken);
        const userData = await getMeApi();
        setUser(userData);
      } catch (err) {
        setUser(null);
        setAccessToken(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    const handleForceLogout = () => {
      setUser(null);
      setAccessToken(null);
    };
    window.addEventListener('auth:logout', handleForceLogout);
    return () => window.removeEventListener('auth:logout', handleForceLogout);
  }, []);

  const login = async (email, password) => {
    const { accessToken, user: userData } = await loginApi(email, password);
    setAccessToken(accessToken);
    setUser(userData);
    return userData;
  };

  const register = async (formData) => {
    const { accessToken, user: userData } = await registerApi(formData);
    setAccessToken(accessToken);
    setUser(userData);
    return userData;
  };

  const logout = async () => {
    try {
      await logoutApi();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  // 💡 העדכון המלא: שימור דגלי הערוץ והפרופיל העסקי בעת עדכון State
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
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);