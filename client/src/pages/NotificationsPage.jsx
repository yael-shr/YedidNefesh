import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { ensureSocketConnected, socket } from '../socket/socketClient';

function formatTime(dateStr) {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function getNotificationBadge(type) {
  switch (type) {
    case 'direct_share':
      return {
        label: 'שיתוף סרטון',
        style: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
      };
    case 'comment_tag':
      return {
        label: 'תיוג בתגובה',
        style: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
      };
    case 'video_tag':
      return {
        label: 'תיוג בסרטון',
        style: 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300',
      };
    default:
      return {
        label: 'התראה',
        style: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      };
  }
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const userId = user?._id || user?.id || null;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/notifications');
      const list = res.data?.data?.notifications ?? [];
      const count = res.data?.data?.unreadCount ?? 0;
      setNotifications(Array.isArray(list) ? list : []);
      setUnreadCount(Number(count) || 0);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בטעינת ההתראות');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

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

    const handleNewNotification = (payload) => {
      const incoming = payload?.notification || payload;
      if (!incoming?._id) {
        loadNotifications();
        return;
      }

      setNotifications((prev) => {
        if (prev.some((n) => String(n._id) === String(incoming._id))) {
          return prev;
        }
        return [incoming, ...prev];
      });

      if (!incoming.isRead) {
        setUnreadCount((prev) => prev + 1);
      }
    };

    const handleNotificationRead = (payload) => {
      const readId = payload?.notificationId;
      if (!readId) return;

      setNotifications((prev) =>
        prev.map((n) =>
          String(n._id) === String(readId) ? { ...n, isRead: true } : n
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    };

    const handleNotificationReadAll = () => {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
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
  }, [isAuthenticated, userId, loadNotifications]);

  const handleOpenNotification = async (item) => {
    if (!item.isRead) {
      try {
        await api.patch(`/notifications/${item._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // ממשיכים לניווט גם אם הסימון נכשל
      }
    }

    const targetVideoId = item.videoId?._id || item.videoId;
    if (targetVideoId) {
      navigate(`/watch/${targetVideoId}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בסימון ההתראות');
    }
  };

  const displayedNotifications =
    filter === 'unread'
      ? notifications.filter((n) => !n.isRead)
      : notifications;

  return (
    <div className="mx-auto max-w-3xl pb-10">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
        {/* כותרת ופעולות */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              התראות
            </h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700 dark:bg-red-950/60 dark:text-red-400">
                {unreadCount} חדשות
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === 'all'
                  ? 'bg-slate-900 text-white dark:bg-sky-600 dark:text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              הכל ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === 'unread'
                  ? 'bg-slate-900 text-white dark:bg-sky-600 dark:text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              לא נקראו ({unreadCount})
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="mr-1 rounded-full px-2.5 py-1 text-xs font-semibold text-sky-700 transition hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/40"
              >
                סמן הכל כנקרא
              </button>
            )}
          </div>
        </div>

        {/* שגיאה */}
        {error && (
          <div
            role="alert"
            className="border-b border-red-200 bg-red-50 px-6 py-3 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
          >
            {error}
          </div>
        )}

        {/* תוכן הרשימה */}
        {loading ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-start gap-4 px-5 py-4 animate-pulse sm:px-6"
              >
                <div className="h-11 w-11 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="flex gap-2">
                    <div className="h-4 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
                    <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedNotifications.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              {filter === 'unread' ? 'אין התראות שלא נקראו' : 'עדיין אין לך התראות'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {displayedNotifications.map((item) => {
              const badge = getNotificationBadge(item.type);
              const senderInitial = (
                item.senderId?.displayName?.[0] ||
                item.senderId?.username?.[0] ||
                '🔔'
              ).toUpperCase();
              const hasTargetVideo = Boolean(item.videoId?._id || item.videoId);

              return (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleOpenNotification(item)}
                  className={`flex w-full items-start gap-4 px-5 py-4 text-right transition sm:px-6 ${
                    !item.isRead
                      ? 'bg-sky-50/70 hover:bg-sky-50 dark:bg-sky-950/25 dark:hover:bg-sky-950/40'
                      : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {/* אווטאר שולח */}
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-bold text-white dark:bg-sky-700">
                    {senderInitial}
                  </div>

                  {/* תוכן ההתראה */}
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.style}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        {formatTime(item.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
                      {item.message}
                    </p>

                    {hasTargetVideo && (
                      <span className="mt-1.5 inline-block text-xs font-medium text-sky-700 dark:text-sky-400">
                        לחצי לצפייה בסרטון ←
                      </span>
                    )}
                  </div>

                  {/* אינדיקטור לא נקרא */}
                  {!item.isRead && (
                    <span
                      title="לא נקרא"
                      className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-600 dark:bg-sky-400"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}