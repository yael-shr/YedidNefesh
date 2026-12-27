import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import { ensureSocketConnected, socket } from '../../socket/socketClient';

export default function NotificationBell() {
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const userId = user?._id || user?.id || null;
  const [unreadCount, setUnreadCount] = useState(0);
  const effectiveUnreadCount = isAuthenticated ? unreadCount : 0;

  const loadUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    try {
      const res = await api.get('/notifications');
      const count = res.data?.data?.unreadCount ?? 0;
      setUnreadCount(Number(count) || 0);
    } catch {
      // שקט במקרה של שגיאת רשת זמנית
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    if (isAuthenticated) {
      api
        .get('/notifications')
        .then((res) => {
          if (!active) return;
          const count = res.data?.data?.unreadCount ?? 0;
          setUnreadCount(Number(count) || 0);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [isAuthenticated, location.pathname, loadUnreadCount]);

  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    const normalizedUserId = String(userId);
    ensureSocketConnected();

    const joinUserRoom = () => {
      socket.emit('join:user', normalizedUserId);
    };

    if (socket.connected) {
      joinUserRoom();
    }
    socket.on('connect', joinUserRoom);

    const handleNewNotification = () => {
      setUnreadCount((prev) => prev + 1);
    };

    const handleNotificationRead = () => {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    };

    const handleNotificationReadAll = () => {
      setUnreadCount(0);
    };

    socket.on('notification:new', handleNewNotification);
    socket.on('notification:read', handleNotificationRead);
    socket.on('notification:read_all', handleNotificationReadAll);

    return () => {
      socket.off('connect', joinUserRoom);
      socket.off('notification:new', handleNewNotification);
      socket.off('notification:read', handleNotificationRead);
      socket.off('notification:read_all', handleNotificationReadAll);
      socket.emit('leave:user', normalizedUserId);
    };
  }, [isAuthenticated, userId]);

  const isActive = location.pathname === '/notifications';

  return (
    <Link
      to="/notifications"
      aria-label={effectiveUnreadCount > 0 ? `התראות (${effectiveUnreadCount} חדשות)` : 'התראות'}
      title="התראות"
      className={`relative flex h-9 w-9 items-center justify-center rounded-full border shadow-xs transition ${
        isActive
          ? 'border-[#D81B45] bg-[#D81B45] text-white shadow-[#D81B45]/25'
          : 'border-stone-200/80 bg-white text-[#475569] hover:border-stone-300 hover:bg-stone-100 hover:text-[#0F172A] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8] dark:hover:border-slate-700 dark:hover:bg-[#1D2840] dark:hover:text-white'
      }`}
    >
      <svg
        className="h-4.5 w-4.5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
        />
      </svg>

      {effectiveUnreadCount > 0 && (
        <span className="absolute -top-1 -left-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D81B45] px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-[#090D1A]">
          {effectiveUnreadCount > 99 ? '99+' : effectiveUnreadCount}
        </span>
      )}
    </Link>
  );
}