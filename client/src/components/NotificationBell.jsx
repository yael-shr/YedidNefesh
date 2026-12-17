import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { ensureSocketConnected, socket } from '../socket/socketClient';

export default function NotificationBell() {
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const userId = user?._id || user?.id || null;
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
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
    loadUnreadCount();
  }, [loadUnreadCount, location.pathname]);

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
      aria-label="התראות"
      className={`relative flex items-center justify-center rounded-full p-2 transition ${
        isActive
          ? 'bg-red-600 text-white'
          : 'bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white'
      }`}
    >
      <span className="text-base leading-none">🔔</span>
      {unreadCount > 0 && (
        <span className="absolute -top-1 -left-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white ring-2 ring-slate-900">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}