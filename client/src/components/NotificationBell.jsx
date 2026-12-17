import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../services/api';

export default function NotificationBell() {
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUnreadCount = async () => {
    try {
      const res = await api.get('/notifications');
      const count = res.data?.data?.unreadCount ?? 0;
      setUnreadCount(Number(count) || 0);
    } catch {
      // שקט במקרה של שגיאת רשת זמנית
    }
  };

  useEffect(() => {
    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, 20000);
    return () => clearInterval(interval);
  }, [location.pathname]);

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