import { Component, useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import AdminDashboardCharts from '../components/admin/AdminDashboardCharts';


class ChartsErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, retryKey: 0 };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('AdminDashboardCharts render error:', error);
  }

  handleRetry = () => {
    this.setState((prev) => ({ hasError: false, retryKey: prev.retryKey + 1 }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-right text-red-700 shadow-sm dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300">
          <p className="font-semibold">אירעה שגיאה בטעינת והצגת הגרפים.</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="cursor-pointer rounded-full border border-red-300 bg-white px-5 py-2 text-xs font-semibold text-red-800 shadow-xs transition hover:bg-red-50 active:scale-95 dark:border-red-800 dark:bg-[#161F33] dark:text-rose-300 dark:hover:bg-red-950/60"
          >
            🔄 נסה שוב
          </button>
        </div>
      );
    }

    return <AdminDashboardCharts key={this.state.retryKey} />;
  }
}

export function AdminDashboard() {
  const { user } = useAuth();

  // ניהול לשוניות עבודה
  const [activeTab, setActiveTab] = useState('campaigns'); // 'campaigns' | 'reports' | 'users' | 'channels'

  // State לנתונים אמיתיים מהשרת
  const [campaigns, setCampaigns] = useState([]);
  const [reports, setReports] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [channelsList, setChannelsList] = useState([]);

  // תיבות סינון וחיפוש מהיר
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [channelSearchQuery, setChannelSearchQuery] = useState('');

  // מצבי טעינה ומשוב
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });
  const [rejectionReasons, setRejectionReasons] = useState({});

  const showMessage = useCallback((type, text) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
  }, []);

  const fetchAdminData = useCallback(async () => {
    try {
      setLoading(true);

      const [campaignsRes, reportsRes, usersRes, channelsRes] = await Promise.allSettled([
        api.get('/admin/campaigns?status=pending'),
        api.get('/admin/reports?status=pending'),
        api.get('/admin/users'),
        api.get('/admin/channels'),
      ]);

      if (campaignsRes.status === 'fulfilled') {
        const rawCampaigns =
          campaignsRes.value.data?.data?.campaigns ||
          campaignsRes.value.data?.data ||
          campaignsRes.value.data ||
          [];
        setCampaigns(Array.isArray(rawCampaigns) ? rawCampaigns : []);
      }

      if (reportsRes.status === 'fulfilled') {
        const rawReports =
          reportsRes.value.data?.data?.reports ||
          reportsRes.value.data?.data ||
          reportsRes.value.data ||
          [];
        setReports(Array.isArray(rawReports) ? rawReports : []);
      }

      if (usersRes.status === 'fulfilled') {
        const rawUsers =
          usersRes.value.data?.data?.users ||
          usersRes.value.data?.data ||
          usersRes.value.data ||
          [];
        setUsersList(Array.isArray(rawUsers) ? rawUsers : []);
      }

      if (channelsRes.status === 'fulfilled') {
        const rawChannels =
          channelsRes.value.data?.data?.channels ||
          channelsRes.value.data?.data ||
          channelsRes.value.data ||
          [];
        setChannelsList(Array.isArray(rawChannels) ? rawChannels : []);
      }
    } catch {
      showMessage('error', 'שגיאה בטעינת נתוני הניהול מהשרת');
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  // 1. אישור או דחיית קמפיין
  const handleReviewCampaign = async (campaignId, status) => {
    const reason = rejectionReasons[campaignId] || '';
    if (status === 'rejected' && !reason.trim()) {
      showMessage('error', 'חובה להזין נימוק בעת דחיית קמפיין');
      return;
    }

    try {
      await api.put(`/admin/campaigns/${campaignId}/review`, {
        status,
        rejectionReason: status === 'rejected' ? reason : undefined,
      });

      setCampaigns((prev) => prev.filter((c) => c._id !== campaignId));
      showMessage(
        'success',
        status === 'approved'
          ? '✅ הקמפיין אושר בהצלחה ועלה לאוויר!'
          : '❌ הקמפיין נדחה ונשלחה הודעה למפרסם'
      );
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.error?.message || 'שגיאה בעדכון סטטוס הקמפיין'
      );
    }
  };

  // 2. טיפול בדיווח
  const handleResolveReport = async (reportId, action) => {
    try {
      await api.put(`/admin/reports/${reportId}/resolve`, { action });
      setReports((prev) => prev.filter((r) => r._id !== reportId));
      showMessage('success', '⚖️ הדיווח טופל בהצלחה וסומן כסגור');
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.error?.message || 'שגיאה בטיפול בדיווח'
      );
    }
  };

  // 3. חסימה או שחרור משתמש
  const handleToggleUserBlock = async (userId, currentBlockedState) => {
    const nextState = !currentBlockedState;
    try {
      await api.put(`/admin/users/${userId}/status`, {
        isAccountBlocked: nextState,
        blockReasonDetails: nextState ? 'חסימה יזומה ע"י מנהל המערכת' : null,
      });

      setUsersList((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isAccountBlocked: nextState } : u))
      );

      showMessage(
        'success',
        nextState
          ? '🚫 המשתמש נחסם בהצלחה מגישה למערכת'
          : '✅ החסימה הוסרה והמשתמש הוחזר לפעילות'
      );
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.error?.message || 'שגיאה בעדכון סטטוס המשתמש'
      );
    }
  };

  // 4. חסימה או שחרור ערוץ תוכן
  const handleToggleChannelBlock = async (channelId, currentBlockedState) => {
    const nextState = !currentBlockedState;
    try {
      await api.put(`/admin/channels/${channelId}/status`, {
        isBlocked: nextState,
        blockedReason: nextState
          ? 'חסימת ערוץ יזומה ע"י מנהל המערכת בגין הפרת כללים'
          : null,
      });

      setChannelsList((prev) =>
        prev.map((ch) => (ch._id === channelId ? { ...ch, isBlocked: nextState } : ch))
      );

      showMessage(
        'success',
        nextState
          ? '🚫 הערוץ נחסם בהצלחה והורד מפעילות'
          : '✅ חסימת הערוץ הוסרה והוא הוחזר לפעילות'
      );
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.error?.message || 'שגיאה בעדכון סטטוס הערוץ'
      );
    }
  };

  const filteredUsers = usersList.filter((u) => {
    const query = userSearchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      (u.displayName && u.displayName.toLowerCase().includes(query)) ||
      (u.username && u.username.toLowerCase().includes(query)) ||
      (u.email && u.email.toLowerCase().includes(query))
    );
  });

  const filteredChannels = channelsList.filter((ch) => {
    const query = channelSearchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      (ch.name && ch.name.toLowerCase().includes(query)) ||
      (ch.description && ch.description.toLowerCase().includes(query))
    );
  });

  const tabsConfig = [
    {
      id: 'campaigns',
      label: 'אישור קמפיינים',
      icon: '📢',
      count: campaigns.length,
      badgeColor: campaigns.length > 0
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
        : 'bg-slate-100 text-slate-600 dark:bg-[#121929] dark:text-slate-400',
    },
    {
      id: 'reports',
      label: 'טיפול בדיווחים',
      icon: '🚩',
      count: reports.length,
      badgeColor: reports.length > 0
        ? 'bg-rose-100 text-[#D81B45] dark:bg-[#D81B45]/20 dark:text-rose-300'
        : 'bg-slate-100 text-slate-600 dark:bg-[#121929] dark:text-slate-400',
    },
    {
      id: 'users',
      label: 'ניהול משתמשים',
      icon: '👥',
      count: usersList.length,
      badgeColor: 'bg-slate-100 text-slate-600 dark:bg-[#121929] dark:text-slate-400',
    },
    {
      id: 'channels',
      label: 'ערוצי תוכן',
      icon: '📺',
      count: channelsList.length,
      badgeColor: 'bg-slate-100 text-slate-600 dark:bg-[#121929] dark:text-slate-400',
    },
  ];

  return (
    <main dir="rtl" className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* כותרת העמוד וכפתור רענון באותה שורה */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800/60 dark:bg-[#161F33]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D81B45]/10 text-2xl shadow-inner dark:bg-[#D81B45]/20">
              🛡️
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-[#0F172A] dark:text-white sm:text-3xl">
                דשבורד מנהל מערכת
              </h1>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                שלום <span className="font-semibold text-[#0F172A] dark:text-white">{user?.displayName || user?.username}</span>, מעקב וניהול בזמן אמת אחר קמפיינים, דיווחים, משתמשים וערוצי תוכן.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchAdminData}
            disabled={loading}
            className="inline-flex cursor-pointer items-center justify-center gap-2 self-start rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#0F172A] shadow-xs transition hover:border-[#D81B45]/40 hover:bg-slate-50 active:scale-95 disabled:pointer-events-none disabled:opacity-50 dark:border-slate-700/80 dark:bg-[#121929] dark:text-white dark:hover:border-[#D81B45]/50 dark:hover:bg-[#1A243B] sm:self-auto"
          >
            <span className={`inline-block ${loading ? 'animate-spin' : ''}`}>
              🔄
            </span>
            <span>{loading ? 'מרענן נתונים...' : 'רענון נתונים'}</span>
          </button>
        </div>
      </div>

      {/* כרטיסי מדדים קומפקטיים (KPI Cards) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* קמפיינים ממתינים */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-amber-300/80 hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33] dark:hover:border-amber-500/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              קמפיינים ממתינים
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-sm text-[#D97706] dark:text-amber-400">
              📢
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="text-2xl font-black text-[#D97706] dark:text-amber-400 sm:text-3xl">
              {campaigns.length}
            </p>
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              ממתינים לאישור
            </span>
          </div>
        </div>

        {/* דיווחים פתוחים */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#D81B45]/50 hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33] dark:hover:border-[#D81B45]/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              דיווחים פתוחים
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D81B45]/10 text-sm text-[#D81B45] dark:text-rose-400">
              🚩
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="text-2xl font-black text-[#D81B45] dark:text-rose-400 sm:text-3xl">
              {reports.length}
            </p>
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              דורשים טיפול
            </span>
          </div>
        </div>

        {/* משתמשים רשומים */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300/80 hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33] dark:hover:border-blue-500/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              משתמשים רשומים
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-sm text-blue-600 dark:text-blue-400">
              👥
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="text-2xl font-black text-[#0F172A] dark:text-white sm:text-3xl">
              {usersList.length}
            </p>
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              בכל המערכת
            </span>
          </div>
        </div>

        {/* ערוצי תוכן */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300/80 hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33] dark:hover:border-indigo-500/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              ערוצי תוכן
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-sm text-indigo-600 dark:text-indigo-400">
              📺
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="text-2xl font-black text-[#0F172A] dark:text-white sm:text-3xl">
              {channelsList.length}
            </p>
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              ערוצים פעילים
            </span>
          </div>
        </div>
      </div>

      {/* אנליטיקה וגרפים */}
      <ChartsErrorBoundary />

      {/* הודעת משוב פעולות מנהל */}
      {actionMessage.text && (
        <div
          role="alert"
          className={`flex items-center gap-3 rounded-2xl border p-4 text-sm font-semibold shadow-xs transition ${
            actionMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-rose-300'
          }`}
        >
          <span>{actionMessage.type === 'success' ? '✨' : '⚠️'}</span>
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* לשוניות ניווט (Tabs) עם גלילה אופקית מותאמת לנייד */}
      <div className="border-b border-slate-200/80 dark:border-slate-800/60">
        <nav className="flex gap-2 overflow-x-auto pb-px" aria-label="לשוניות ניהול">
          {tabsConfig.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 cursor-pointer items-center gap-2.5 border-b-2 px-5 py-3.5 text-sm font-bold transition ${
                  isActive
                    ? 'border-[#D81B45] text-[#D81B45] dark:text-rose-400'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-[#0F172A] dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-white'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold transition ${
                    isActive
                      ? 'bg-[#D81B45]/15 text-[#D81B45] dark:bg-[#D81B45]/25 dark:text-rose-300'
                      : tab.badgeColor
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* מצב טעינה כללי */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500 dark:text-slate-400">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D81B45] border-t-transparent" />
          <p className="mt-4 text-sm font-medium">טוען נתוני ניהול מהשרת...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: אישור קמפיינים */}
          {activeTab === 'campaigns' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                  קמפיינים ממומנים הממתינים לאישור מנהל
                </h2>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  סה״כ ממתינים: {campaigns.length}
                </span>
              </div>

              {campaigns.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-slate-400">
                  <div className="mb-2 text-3xl">🎉</div>
                  <p className="font-semibold text-[#0F172A] dark:text-white">אין כרגע קמפיינים חדשים הממתינים לאישור.</p>
                  <p className="mt-1 text-xs text-slate-400">קמפיינים שיוגשו לבדיקה על ידי מפרסמים יופיעו כאן.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {campaigns.map((c) => (
                    <div
                      key={c._id}
                      className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33]"
                    >
                      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-slate-800/60">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#B45309] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                              ⏳ {c.status || 'pending'}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-[#0F1629] dark:text-slate-300">
                              תקציב: ₪{Number(c.budgetTotal || 0).toLocaleString()}
                            </span>
                          </div>

                          <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                            {c.name || c.creative?.title || 'קמפיין פרסומי ללא שם'}
                          </h3>

                          {c.creative?.targetUrl && (
                            <p className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                              <span className="font-semibold text-slate-700 dark:text-slate-300" dir="rtl">קישור יעד:</span>{' '}
                              <a
                                href={c.creative.targetUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#D81B45] underline hover:opacity-80"
                              >
                                {c.creative.targetUrl}
                              </a>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => handleReviewCampaign(c._id, 'approved')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95"
                          >
                            <span>✓</span>
                            <span>אישור לעלייה</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewCampaign(c._id, 'rejected')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#D81B45] px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#B01235] active:scale-95"
                          >
                            <span>✕</span>
                            <span>דחיית קמפיין</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`rejection-${c._id}`}
                          className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400"
                        >
                          נימוק לדחייה (נדרש אך ורק במקרה של דחיית הקמפיין):
                        </label>
                        <input
                          id={`rejection-${c._id}`}
                          type="text"
                          placeholder="הזן כאן נימוק ברור לדחייה שיועבר למפרסם..."
                          value={rejectionReasons[c._id] || ''}
                          onChange={(e) =>
                            setRejectionReasons({
                              ...rejectionReasons,
                              [c._id]: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-[#0F172A] placeholder-slate-400 outline-none transition focus:border-[#D81B45] focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-slate-500 dark:focus:border-[#D81B45] dark:focus:bg-[#0F1629]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: טיפול בדיווחים */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                  תור דיווחי משתמשים פתוחים
                </h2>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  סה״כ דיווחים: {reports.length}
                </span>
              </div>

              {reports.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-slate-400">
                  <div className="mb-2 text-3xl">✨</div>
                  <p className="font-semibold text-[#0F172A] dark:text-white">אין דיווחים פתוחים לטיפול כרגע.</p>
                  <p className="mt-1 text-xs text-slate-400">כל דיווחי המשתמשים במערכת טופלו ונסגרו בהצלחה.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reports.map((r) => (
                    <div
                      key={r._id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center dark:border-slate-800/60 dark:bg-[#161F33]"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-[#D81B45] dark:border-[#D81B45]/30 dark:bg-[#D81B45]/15 dark:text-rose-300">
                            🚩 דיווח על {r.targetType || 'תוכן'}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                          סיבה: <span className="text-slate-800 dark:text-slate-200">{r.reason}</span>
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">פירוט המדווח:</span>{' '}
                          {r.details || 'ללא פירוט נוסף'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 self-end sm:self-auto">
                        <button
                          type="button"
                          onClick={() => handleResolveReport(r._id, 'actioned')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#D81B45] px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#B01235] active:scale-95"
                        >
                          <span>⚖️</span>
                          <span>נקוט פעולה וסגור</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveReport(r._id, 'dismissed')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:bg-[#0F1629] dark:text-slate-300 dark:hover:bg-[#1D2840] dark:hover:text-white"
                        >
                          <span>דחה דיווח</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ניהול משתמשים */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                    רשימת כל המשתמשים במערכת
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    סה״כ משתמשים רשומים: {usersList.length}
                  </p>
                </div>

                <div className="relative w-full sm:w-80">
                  <input
                    type="text"
                    placeholder="חיפוש לפי שם, כינוי או דוא״ל..."
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    className="w-full rounded-full border border-slate-200 bg-white py-2 pe-10 ps-4 text-xs text-[#0F172A] placeholder-slate-400 shadow-xs outline-none transition focus:border-[#D81B45] focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:placeholder-slate-500"
                  />
                  <span className="pointer-events-none absolute inset-y-0 end-3.5 flex items-center text-xs text-slate-400">
                    🔍
                  </span>
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-slate-400">
                  <div className="mb-2 text-3xl">👥</div>
                  <p className="font-semibold text-[#0F172A] dark:text-white">
                    {userSearchQuery
                      ? 'לא נמצאו משתמשים התואמים את החיפוש.'
                      : 'אין משתמשים רשומים במערכת.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredUsers.map((u) => (
                    <div
                      key={u._id}
                      className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${
                        u.isAccountBlocked
                          ? 'border-rose-200 bg-rose-50/50 dark:border-[#D81B45]/35 dark:bg-[#D81B45]/10'
                          : 'border-slate-200 bg-white dark:border-slate-800/60 dark:bg-[#161F33]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D81B45]/10 text-xs font-bold text-[#D81B45] dark:bg-[#D81B45]/20 dark:text-rose-300">
                            {(u.displayName || u.username || 'U').slice(0, 2).toUpperCase()}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              u.isAccountBlocked
                                ? 'border border-rose-200 bg-rose-100 text-[#D81B45] dark:border-[#D81B45]/30 dark:bg-[#D81B45]/20 dark:text-rose-300'
                                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                            }`}
                          >
                            {u.isAccountBlocked ? '🔴 חסום' : '🟢 פעיל'}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-bold text-[#0F172A] dark:text-white">
                            {u.displayName || u.username}
                          </h3>
                          <p className="mt-0.5 text-right font-mono text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                            {u.email}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(u.roles || [u.role || 'user']).map((role, idx) => (
                            <span
                              key={idx}
                              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-[#0F1629] dark:text-slate-300"
                            >
                              {role}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800/60">
                        <button
                          type="button"
                          onClick={() => handleToggleUserBlock(u._id, u.isAccountBlocked)}
                          className={`w-full cursor-pointer rounded-full py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 ${
                            u.isAccountBlocked
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-[#D81B45] hover:bg-[#B01235]'
                          }`}
                        >
                          {u.isAccountBlocked ? 'שחרר חסימה' : '🚫 חסום משתמש'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ניהול ערוצי תוכן */}
          {activeTab === 'channels' && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                    רשימת ערוצי התוכן במערכת
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    סה״כ ערוצים במערכת: {channelsList.length}
                  </p>
                </div>

                <div className="relative w-full sm:w-80">
                  <input
                    type="text"
                    placeholder="חיפוש לפי שם ערוץ או תיאור..."
                    value={channelSearchQuery}
                    onChange={(e) => setChannelSearchQuery(e.target.value)}
                    className="w-full rounded-full border border-slate-200 bg-white py-2 pe-10 ps-4 text-xs text-[#0F172A] placeholder-slate-400 shadow-xs outline-none transition focus:border-[#D81B45] focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:placeholder-slate-500"
                  />
                  <span className="pointer-events-none absolute inset-y-0 end-3.5 flex items-center text-xs text-slate-400">
                    🔍
                  </span>
                </div>
              </div>

              {filteredChannels.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-slate-400">
                  <div className="mb-2 text-3xl">📺</div>
                  <p className="font-semibold text-[#0F172A] dark:text-white">
                    {channelSearchQuery
                      ? 'לא נמצאו ערוצים התואמים את החיפוש.'
                      : 'אין ערוצים פעילים במערכת.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredChannels.map((ch) => (
                    <div
                      key={ch._id}
                      className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${
                        ch.isBlocked
                          ? 'border-rose-200 bg-rose-50/50 dark:border-[#D81B45]/35 dark:bg-[#D81B45]/10'
                          : 'border-slate-200 bg-white dark:border-slate-800/60 dark:bg-[#161F33]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#D81B45] text-lg text-white shadow-sm shadow-[#D81B45]/25">
                              📺
                            </span>
                            <div>
                              <h3 className="font-bold text-[#0F172A] dark:text-white">
                                {ch.name}
                              </h3>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                עוקבים: {Number(ch.followersCount || 0).toLocaleString()} | צפיות:{' '}
                                {Number(ch.totalViews || 0).toLocaleString()}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              ch.isBlocked
                                ? 'border border-rose-200 bg-rose-100 text-[#D81B45] dark:border-[#D81B45]/30 dark:bg-[#D81B45]/20 dark:text-rose-300'
                                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                            }`}
                          >
                            {ch.isBlocked ? '🔴 חסום' : '🟢 פעיל'}
                          </span>
                        </div>

                        {ch.description && (
                          <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                            {ch.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800/60">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleChannelBlock(ch._id, ch.isBlocked)
                          }
                          className={`w-full cursor-pointer rounded-full py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 ${
                            ch.isBlocked
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-[#D81B45] hover:bg-[#B01235]'
                          }`}
                        >
                          {ch.isBlocked ? 'שחרר חסימת ערוץ' : '🚫 חסום ערוץ תוכן'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default AdminDashboard;
