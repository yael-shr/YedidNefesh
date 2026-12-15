import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const RoleGuard = ({ children, requiredRole, requireChannel, requireBusiness }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="p-8 text-center text-gray-600">טוען נתונים...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // בדיקת תפקיד מפורש (כמו 'admin')
  if (requiredRole && !user?.roles?.includes(requiredRole)) {
    return (
      <div className="p-8 text-center text-red-600 font-bold dir-rtl">
        אין לך הרשאה לגשת לדף זה.
      </div>
    );
  }

  // בדיקת דגל ערוץ יוצר
  if (requireChannel && !user?.hasChannel) {
    return <Navigate to="/profile" replace />;
  }

  // בדיקת דגל פרופיל עסקי
  if (requireBusiness && !user?.hasBusinessProfile) {
    return <Navigate to="/profile" replace />;
  }

  return children;
};