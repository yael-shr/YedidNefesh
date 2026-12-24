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
        <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-right text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300">
          <p>אירעה שגיאה בהצגת הגרפים.</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="rounded-full border border-red-300 bg-white px-4 py-1.5 text-sm font-medium text-red-800 transition hover:bg-red-100 dark:border-red-800 dark:bg-[#161F33] dark:text-rose-300 dark:hover:bg-red-950/60"
          >
            נסה שוב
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

  return (
    <main dir="rtl" className="mx-auto max-w-[1440px] space-y-6 pb-10">
      {/* כותרת מנהל מערכת */}
      <div className="rounded-2xl bg-gradient-to-l from-[#D81B45] via-[#BE163B] to-[#8F0E2B] p-6 text-white shadow-md shadow-[#D81B45]/20 sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">🛡️ דאשבורד ניהול</h1>
            <p className="mt-2 text-sm text-rose-100">
              שלום {user?.displayName || user?.username}, מעקב בזמן אמת אחר צפיות, צמיחת
              קהילה, ערוצים מובילים וקמפיינים ממומנים.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchAdminData}
            className="self-start rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25 sm:self-auto"
          >
            🔄 רענון נתונים
          </button>
        </div>
      </div>

      {/* כרטיסי מדדים מהירים (KPIs) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">קמפיינים ממתינים</p>
          <p className="mt-2 text-3xl font-extrabold text-[#D97706] dark:text-amber-400">
            {campaigns.length}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">דיווחים פתוחים</p>
          <p className="mt-2 text-3xl font-extrabold text-[#D81B45] dark:text-rose-400">
            {reports.length}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">משתמשים רשומים</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0F172A] dark:text-white">
            {usersList.length}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">ערוצי תוכן</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0F172A] dark:text-white">
            {channelsList.length}
          </p>
        </div>
      </div>

      {/* גרפים ואנליטיקה */}
      <ChartsErrorBoundary />

      {/* הודעת משוב בלייב */}
      {actionMessage.text && (
        <div
          className={`rounded-2xl border p-4 text-sm font-semibold transition ${
            actionMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-rose-300'
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      {/* לשוניות ניווט (Tabs) */}
      <div className="flex gap-1 overflow-x-auto border-b border-stone-200/80 dark:border-slate-800/60">
        <button
          type="button"
          onClick={() => setActiveTab('campaigns')}
          className={`shrink-0 border-b-2 px-5 py-3 text-sm font-bold transition ${
            activeTab === 'campaigns'
              ? 'border-[#D81B45] text-[#D81B45] dark:text-rose-400'
              : 'border-transparent text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
          }`}
        >
          📢 אישור קמפיינים ({campaigns.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`shrink-0 border-b-2 px-5 py-3 text-sm font-bold transition ${
            activeTab === 'reports'
              ? 'border-[#D81B45] text-[#D81B45] dark:text-rose-400'
              : 'border-transparent text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
          }`}
        >
          🚩 טיפול בדיווחים ({reports.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`shrink-0 border-b-2 px-5 py-3 text-sm font-bold transition ${
            activeTab === 'users'
              ? 'border-[#D81B45] text-[#D81B45] dark:text-rose-400'
              : 'border-transparent text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
          }`}
        >
          🚫 ניהול משתמשים ({usersList.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('channels')}
          className={`shrink-0 border-b-2 px-5 py-3 text-sm font-bold transition ${
            activeTab === 'channels'
              ? 'border-[#D81B45] text-[#D81B45] dark:text-rose-400'
              : 'border-transparent text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
          }`}
        >
          📺 ניהול וחסימת ערוצים ({channelsList.length})
        </button>
      </div>

      {/* טעינה */}
      {loading ? (
        <div className="py-12 text-center text-[#64748B] dark:text-[#94A3B8]">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#D81B45] border-t-transparent" />
          <p className="mt-3 text-sm">טוען נתוני ניהול מהשרת...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: אישור קמפיינים */}
          {activeTab === 'campaigns' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                קמפיינים ממומנים הממתינים לאישור מנהל
              </h2>
              {campaigns.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-[#64748B] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8]">
                  אין כרגע קמפיינים חדשים הממתינים לאישור.
                </div>
              ) : (
                campaigns.map((c) => (
                  <div
                    key={c._id}
                    className="flex flex-col gap-4 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]"
                  >
                    <div className="flex flex-col justify-between gap-2 border-b border-stone-200/70 pb-3 sm:flex-row sm:items-center dark:border-slate-800/60">
                      <div>
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-[#B45309] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                          {c.status || 'pending'}
                        </span>
                        <h3 className="mt-1.5 text-lg font-bold text-[#0F172A] dark:text-white">
                          {c.name || c.creative?.title || 'קמפיין פרסומי'}
                        </h3>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          תקציב כולל: ₪{c.budgetTotal} | קישור יעד: {c.creative?.targetUrl}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleReviewCampaign(c._id, 'approved')}
                          className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                        >
                          אישור לעלייה
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewCampaign(c._id, 'rejected')}
                          className="rounded-full bg-[#D81B45] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#B01235]"
                        >
                          דחיית קמפיין
                        </button>
                      </div>
                    </div>

                    <div>
                      <input
                        type="text"
                        placeholder="נימוק לדחייה (חובה בעת דחייה)..."
                        value={rejectionReasons[c._id] || ''}
                        onChange={(e) =>
                          setRejectionReasons({
                            ...rejectionReasons,
                            [c._id]: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 2: טיפול בדיווחים */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                תור דיווחי משתמשים פתוחים
              </h2>
              {reports.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-[#64748B] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8]">
                  אין דיווחים פתוחים לטיפול כרגע.
                </div>
              ) : (
                reports.map((r) => (
                  <div
                    key={r._id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center dark:border-slate-800/60 dark:bg-[#161F33]"
                  >
                    <div>
                      <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-[#D81B45] dark:border-[#D81B45]/30 dark:bg-[#D81B45]/15 dark:text-rose-300">
                        דיווח על {r.targetType}
                      </span>
                      <h3 className="mt-1.5 font-bold text-[#0F172A] dark:text-white">
                        סיבה: {r.reason}
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        פירוט: {r.details || 'ללא פירוט נוסף'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleResolveReport(r._id, 'actioned')}
                        className="rounded-full bg-[#D81B45] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#B01235]"
                      >
                        נקט פעולה וסגור
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveReport(r._id, 'dismissed')}
                        className="rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-[#475569] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
                      >
                        דחה דיווח
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: ניהול וחסימת משתמשים */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                    רשימת כל המשתמשים במערכת
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    סה״כ משתמשים רשומים: {usersList.length}
                  </p>
                </div>

                <div className="w-full max-w-xs">
                  <input
                    type="text"
                    placeholder={'הזיני כתובת דוא"ל של משתמש...'}
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    className="w-full rounded-full border border-stone-200 bg-white px-4 py-2 text-xs text-[#0F172A] placeholder-[#64748B] shadow-xs outline-none transition focus:border-[#D81B45]/60 focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#161F33]"
                  />
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-[#64748B] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8]">
                  {userSearchQuery
                    ? 'לא נמצאו משתמשים התואמים את החיפוש.'
                    : 'אין משתמשים במערכת.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredUsers.map((u) => (
                    <div
                      key={u._id}
                      className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition ${
                        u.isAccountBlocked
                          ? 'border-rose-200 bg-rose-50/50 dark:border-[#D81B45]/35 dark:bg-[#D81B45]/10'
                          : 'border-stone-200/80 bg-white dark:border-slate-800/60 dark:bg-[#161F33]'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D81B45]/10 text-xs font-bold text-[#D81B45] dark:bg-[#D81B45]/20 dark:text-rose-300">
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
                          <p className="text-right text-xs text-[#64748B] dark:text-[#94A3B8]" dir="ltr">
                            {u.email}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-1 pt-1">
                          {(u.roles || [u.role || 'user']).map((role, idx) => (
                            <span
                              key={idx}
                              className="rounded-full border border-stone-200 bg-stone-100 px-2.5 py-0.5 text-[10px] font-medium text-[#475569] dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8]"
                            >
                              {role}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 border-t border-stone-200/70 pt-3 dark:border-slate-800/60">
                        <button
                          type="button"
                          onClick={() => handleToggleUserBlock(u._id, u.isAccountBlocked)}
                          className={`w-full rounded-full py-2 text-xs font-bold text-white transition ${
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

          {/* TAB 4: ניהול וחסימת ערוצי תוכן */}
          {activeTab === 'channels' && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                    רשימת ערוצי התוכן במערכת
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    סה״כ ערוצים פעילים: {channelsList.length}
                  </p>
                </div>

                <div className="w-full max-w-xs">
                  <input
                    type="text"
                    placeholder="סינון לפי שם ערוץ או תיאור..."
                    value={channelSearchQuery}
                    onChange={(e) => setChannelSearchQuery(e.target.value)}
                    className="w-full rounded-full border border-stone-200 bg-white px-4 py-2 text-xs text-[#0F172A] placeholder-[#64748B] shadow-xs outline-none transition focus:border-[#D81B45]/60 focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#161F33]"
                  />
                </div>
              </div>

              {filteredChannels.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-[#64748B] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8]">
                  {channelSearchQuery
                    ? 'לא נמצאו ערוצים התואמים את החיפוש.'
                    : 'אין ערוצים במערכת.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredChannels.map((ch) => (
                    <div
                      key={ch._id}
                      className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition ${
                        ch.isBlocked
                          ? 'border-rose-200 bg-rose-50/50 dark:border-[#D81B45]/35 dark:bg-[#D81B45]/10'
                          : 'border-stone-200/80 bg-white dark:border-slate-800/60 dark:bg-[#161F33]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D81B45] text-sm font-bold text-white shadow-sm shadow-[#D81B45]/25">
                              📺
                            </span>
                            <div>
                              <h3 className="font-bold text-[#0F172A] dark:text-white">
                                {ch.name}
                              </h3>
                              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                                עוקבים: {ch.followersCount || 0} | צפיות:{' '}
                                {ch.totalViews || 0}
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
                          <p className="line-clamp-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                            {ch.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 border-t border-stone-200/70 pt-3 dark:border-slate-800/60">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleChannelBlock(ch._id, ch.isBlocked)
                          }
                          className={`w-full rounded-full py-2 text-xs font-bold text-white transition ${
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