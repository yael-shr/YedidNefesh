import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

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
      return { label: 'שיתוף סרטון', style: 'bg-sky-100 text-sky-800' };
    case 'comment_tag':
      return { label: 'תיוג בתגובה', style: 'bg-amber-100 text-amber-800' };
    case 'video_tag':
      return { label: 'תיוג בסרטון', style: 'bg-purple-100 text-purple-800' };
    default:
      return { label: 'התראה', style: 'bg-slate-100 text-slate-700' };
  }
}

export default function NotificationsPage() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = async () => {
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
  };

  useEffect(() => {
    loadNotifications();
  }, []);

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
    <div dir="rtl" className="mx-auto max-w-3xl py-6 px-4">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* כותרת ופעולות */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900">התראות</h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                {unreadCount} חדשות
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              הכל ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === 'unread'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              לא נקראו ({unreadCount})
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="mr-2 text-xs font-semibold text-sky-700 hover:underline"
              >
                סמן הכל כנקרא
              </button>
            )}
          </div>
        </div>

        {/* תוכן הרשימה */}
        {error && (
          <div className="bg-red-50 px-6 py-3 text-xs font-medium text-red-700 border-b border-red-100">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">טוען התראות...</div>
        ) : displayedNotifications.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              {filter === 'unread' ? 'אין התראות שלא נקראו' : 'עדיין אין לך התראות'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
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
                  className={`flex w-full items-start gap-4 px-6 py-4 text-right transition hover:bg-slate-50 ${
                    !item.isRead ? 'bg-sky-50/70' : 'bg-white'
                  }`}
                >
                  {/* אווטאר שולח */}
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-bold text-white">
                    {senderInitial}
                  </div>

                  {/* תוכן ההתראה */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.style}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatTime(item.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                      {item.message}
                    </p>

                    {hasTargetVideo && (
                      <span className="mt-1.5 inline-block text-xs font-medium text-sky-700">
                        לחצי לצפייה בסרטון ←
                      </span>
                    )}
                  </div>

                  {/* אינדיקטור לא נקרא */}
                  {!item.isRead && (
                    <span
                      title="לא נקרא"
                      className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-600"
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