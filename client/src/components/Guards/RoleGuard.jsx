import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const RoleGuard = ({
  children,
  requiredRole,
  requireChannel,
  requireBusiness,
  allowCreatorOrAdmin,
}) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div
        dir="rtl"
        className="flex min-h-[40vh] items-center justify-center p-8 text-center text-sm font-medium text-[#64748B] dark:text-[#94A3B8]"
      >
        טוען נתונים...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const isAdmin = user?.roles?.includes('admin');

  // בדיקת הרשאת פרסום: בעל ערוץ פעיל או מנהל מערכת
  if (allowCreatorOrAdmin && !user?.hasChannel && !isAdmin) {
    return <Navigate to="/profile" replace />;
  }

  // בדיקת תפקיד מפורש (כמו 'admin')
  if (requiredRole && !user?.roles?.includes(requiredRole)) {
    return (
      <div
        dir="rtl"
        className="mx-auto mt-10 max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm font-bold text-red-700 shadow-sm dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300"
      >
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