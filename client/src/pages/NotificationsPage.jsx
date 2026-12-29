import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { ensureSocketConnected, socket } from '../socket/socketClient';

function formatTime(dateStr, language) {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleString(language === 'en' ? 'en-US' : 'he-IL', {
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

function getNotificationBadge(type, language) {
  switch (type) {
  case 'new_video':
    return {
      label: language === 'en' ? 'New video' : 'סרטון חדש',
      style: 'border border-red-200 bg-red-50 text-[#D81B45] dark:border-[#D81B45]/30 dark:bg-[#D81B45]/15 dark:text-rose-300',
    };
    case 'direct_share':
      return {
        label: language === 'en' ? 'Video share' : 'שיתוף סרטון',
        style: 'border border-rose-200 bg-rose-50 text-[#D81B45] dark:border-[#D81B45]/30 dark:bg-[#D81B45]/15 dark:text-rose-300',
      };
    case 'comment_tag':
      return {
        label: language === 'en' ? 'Comment mention' : 'תיוג בתגובה',
        style: 'border border-amber-200 bg-amber-50 text-[#B45309] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
      };
    case 'video_tag':
      return {
        label: language === 'en' ? 'Video mention' : 'תיוג בסרטון',
        style: 'border border-purple-200 bg-purple-50 text-purple-800 dark:border-purple-500/30 dark:bg-purple-500/10 dark:text-purple-300',
      };
    default:
      return {
        label: language === 'en' ? 'Notification' : 'התראה',
        style: 'border border-stone-200 bg-stone-100 text-[#475569] dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8]',
      };
  }
}

function getLocalizedNotificationMessage(item, language) {
  const senderName =
    item.senderId?.displayName ||
    item.senderId?.username ||
    (language === 'en' ? 'A user' : 'משתמש');
  const videoTitle = item.videoId?.title
    ? ` "${item.videoId.title}"`
    : '';

  if (item.type === 'direct_share') {
    return language === 'en'
      ? `${senderName} shared a video with you${videoTitle}`
      : `${senderName} שיתף/ה איתך סרטון${videoTitle}`;
  }
  if (item.type === 'comment_tag') {
    return language === 'en'
      ? `${senderName} mentioned you in a comment${videoTitle}`
      : `${senderName} תייג/ה אותך בתגובה${videoTitle}`;
  }
  if (item.type === 'video_tag') {
    return language === 'en'
      ? `${senderName} mentioned you in a video${videoTitle}`
      : `${senderName} תייג/ה אותך בסרטון${videoTitle}`;
  }
  if (item.type === 'new_video') {
    return language === 'en'
      ? `${senderName} uploaded a new video${videoTitle}`
      : `${senderName} העלה סרטון חדש${videoTitle}`;
  }
  return item.message || (language === 'en' ? 'Notification' : 'התראה');
}

export default function NotificationsPage() {
  const { t, i18n } = useTranslation();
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
    let active = true;
    api
      .get('/notifications')
      .then((res) => {
        if (!active) return;
        const list = res.data?.data?.notifications ?? [];
        const count = res.data?.data?.unreadCount ?? 0;
        setNotifications(Array.isArray(list) ? list : []);
        setUnreadCount(Number(count) || 0);
        setLoading(false);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.error?.message ||
            'שגיאה בטעינת ההתראות'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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
      <div className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm transition-colors dark:border-slate-800/60 dark:bg-[#161F33]">
        {/* כותרת ופעולות */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 px-5 py-4 dark:border-slate-800/60 sm:px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              {t('notifications.title')}
            </h1>
            {unreadCount > 0 && (
              <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-[#D81B45] dark:border-[#D81B45]/30 dark:bg-[#D81B45]/15 dark:text-rose-300">
                {unreadCount} {i18n.language === 'en' ? 'new' : 'חדשות'}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === 'all'
                  ? 'bg-[#D81B45] text-white shadow-sm shadow-[#D81B45]/25'
                  : 'border border-stone-200 bg-stone-50 text-[#475569] hover:bg-stone-100 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840]'
              }`}
            >
              {i18n.language === 'en' ? 'All' : 'הכל'} ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === 'unread'
                  ? 'bg-[#D81B45] text-white shadow-sm shadow-[#D81B45]/25'
                  : 'border border-stone-200 bg-stone-50 text-[#475569] hover:bg-stone-100 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840]'
              }`}
            >
              {i18n.language === 'en' ? 'Unread' : 'לא נקראו'} ({unreadCount})
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="mr-1 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#0F1629] dark:text-slate-200 dark:hover:bg-[#1D2840]"
              >
                {t('notifications.markAllRead')}
              </button>
            )}
          </div>
        </div>

        {/* שגיאה */}
        {error && (
          <div
            role="alert"
            className="border-b border-red-200 bg-red-50 px-6 py-3 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        {/* תוכן הרשימה */}
        {loading ? (
          <div className="divide-y divide-stone-200/70 dark:divide-slate-800/60">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-start gap-4 px-5 py-4 animate-pulse sm:px-6"
              >
                <div className="h-11 w-11 shrink-0 rounded-full bg-stone-200 dark:bg-slate-800" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="flex gap-2">
                    <div className="h-4 w-20 rounded-full bg-stone-200 dark:bg-slate-800" />
                    <div className="h-4 w-24 rounded bg-stone-200 dark:bg-slate-800" />
                  </div>
                  <div className="h-4 w-3/4 rounded bg-stone-200 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedNotifications.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#64748B] dark:text-[#94A3B8]">
              {filter === 'unread' ? t('notifications.noNotifications') : t('notifications.noNotifications')}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-200/70 dark:divide-slate-800/60">
            {displayedNotifications.map((item) => {
              const badge = getNotificationBadge(item.type, i18n.language);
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
                      ? 'bg-[#D81B45]/[0.04] hover:bg-[#D81B45]/[0.08] dark:bg-[#D81B45]/10 dark:hover:bg-[#D81B45]/15'
                      : 'bg-white hover:bg-stone-50 dark:bg-[#161F33] dark:hover:bg-[#1D2840]'
                  }`}
                >
                  {/* אווטאר שולח */}
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#D81B45]/10 text-sm font-bold text-[#D81B45] dark:bg-[#D81B45]/20 dark:text-rose-300">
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
                      <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {formatTime(item.createdAt, i18n.language)}
                      </span>
                    </div>

                    <p className="text-sm font-semibold leading-relaxed text-[#0F172A] dark:text-white">
                      {getLocalizedNotificationMessage(item, i18n.language)}
                    </p>

                    {hasTargetVideo && (
                      <span className="mt-1.5 inline-block text-xs font-semibold text-[#D81B45] dark:text-rose-400">
                        {i18n.language === 'en'
                          ? 'Click to watch video'
                          : 'לחצי לצפייה בסרטון ←'}
                      </span>
                    )}
                  </div>

                  {/* אינדיקטור לא נקרא */}
                  {!item.isRead && (
                    <span
                      title="לא נקרא"
                      className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#D81B45]"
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