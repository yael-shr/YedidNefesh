// client/src/pages/AdminDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const AdminDashboard = () => {
  const { user } = useAuth();
  
  // ניהול לשוניות עבודה
  const [activeTab, setActiveTab] = useState('campaigns'); // 'campaigns' | 'reports' | 'users' | 'channels'
  
  // State לנתונים אמיתיים מהשרת
  const [campaigns, setCampaigns] = useState([]);
  const [reports, setReports] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [channelsList, setChannelsList] = useState([]); // 💡 רשימת כל הערוצים במערכת
  
  // תיבות סינון וחיפוש מהיר
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [channelSearchQuery, setChannelSearchQuery] = useState('');
  
  // מצבי טעינה ומשוב
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });
  const [rejectionReasons, setRejectionReasons] = useState({});

  // 💡 שליפת נתוני אמת מה-Backend (קמפיינים, דיווחים, משתמשים וערוצים)
  const fetchAdminData = async () => {
    try {
      setLoading(true);
      
      const [campaignsRes, reportsRes, usersRes, channelsRes] = await Promise.allSettled([
        api.get('/admin/campaigns?status=pending'),
        api.get('/admin/reports?status=pending'),
        api.get('/admin/users'),
        api.get('/admin/channels')
      ]);

      if (campaignsRes.status === 'fulfilled') {
        const rawCampaigns = campaignsRes.value.data?.data?.campaigns || campaignsRes.value.data?.data || campaignsRes.value.data || [];
        setCampaigns(Array.isArray(rawCampaigns) ? rawCampaigns : []);
      }

      if (reportsRes.status === 'fulfilled') {
        const rawReports = reportsRes.value.data?.data?.reports || reportsRes.value.data?.data || reportsRes.value.data || [];
        setReports(Array.isArray(rawReports) ? rawReports : []);
      }

      if (usersRes.status === 'fulfilled') {
        const rawUsers = usersRes.value.data?.data?.users || usersRes.value.data?.data || usersRes.value.data || [];
        setUsersList(Array.isArray(rawUsers) ? rawUsers : []);
      }

      if (channelsRes.status === 'fulfilled') {
        const rawChannels = channelsRes.value.data?.data?.channels || channelsRes.value.data?.data || channelsRes.value.data || [];
        setChannelsList(Array.isArray(rawChannels) ? rawChannels : []);
      }
    } catch (err) {
      showMessage('error', 'שגיאה שטעינת נתוני הניהול מהשרת');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const showMessage = (type, text) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
  };

  // 1️⃣ אישור או דחיית קמפיין
  const handleReviewCampaign = async (campaignId, status) => {
    const reason = rejectionReasons[campaignId] || '';
    if (status === 'rejected' && !reason.trim()) {
      showMessage('error', 'חובה להזין נימוק בעת דחיית קמפיין');
      return;
    }

    try {
      await api.put(`/admin/campaigns/${campaignId}/review`, {
        status,
        rejectionReason: status === 'rejected' ? reason : undefined
      });

      setCampaigns(prev => prev.filter(c => c._id !== campaignId));
      showMessage('success', status === 'approved' ? '✅ הקמפיין אושר בהצלחה ועלה לאוויר!' : '❌ הקמפיין נדחה ונשלחה הודעה למפרסם');
    } catch (err) {
      showMessage('error', err.response?.data?.error?.message || 'שגיאה בעדכון סטטוס הקמפיין');
    }
  };

  // 2️⃣ טיפול בדיווח
  const handleResolveReport = async (reportId, action) => {
    try {
      await api.put(`/admin/reports/${reportId}/resolve`, { action });
      setReports(prev => prev.filter(r => r._id !== reportId));
      showMessage('success', '⚖️ הדיווח טופל בהצלחה וסומן כסגור');
    } catch (err) {
      showMessage('error', err.response?.data?.error?.message || 'שגיאה בטיפול בדיווח');
    }
  };

  // 3️⃣ חסימה או שחרור משתמש
  const handleToggleUserBlock = async (userId, currentBlockedState) => {
    const nextState = !currentBlockedState;
    try {
      await api.put(`/admin/users/${userId}/status`, {
        isAccountBlocked: nextState,
        blockReasonDetails: nextState ? 'חסימה יזומה ע"י מנהל המערכת' : null
      });

      setUsersList(prev =>
        prev.map(u => (u._id === userId ? { ...u, isAccountBlocked: nextState } : u))
      );

      showMessage('success', nextState ? '🚫 המשתמש נחסם בהצלחה מגישה למערכת' : '✅ החסימה הוסרה והמשתמש הוחזר לפעילות');
    } catch (err) {
      showMessage('error', err.response?.data?.error?.message || 'שגיאה בעדכון סטטוס המשתמש');
    }
  };

  // 4️⃣ 💡 חסימה או שחרור ערוץ תוכן (Channel)
  const handleToggleChannelBlock = async (channelId, currentBlockedState) => {
    const nextState = !currentBlockedState;
    try {
      await api.put(`/admin/channels/${channelId}/status`, {
        isBlocked: nextState,
        blockedReason: nextState ? 'חסימת ערוץ יזומה ע"י מנהל המערכת בגין הפרת כללים' : null
      });

      setChannelsList(prev =>
        prev.map(ch => (ch._id === channelId ? { ...ch, isBlocked: nextState } : ch))
      );

      showMessage('success', nextState ? '🚫 הערוץ נחסם בהצלחה והורד מפעילות' : '✅ חסימת הערוץ הוסרה והוא הוחזר לפעילות');
    } catch (err) {
      showMessage('error', err.response?.data?.error?.message || 'שגיאה בעדכון סטטוס הערוץ');
    }
  };

  // סינון משתמשים בלייב
  const filteredUsers = usersList.filter(u => {
    const query = userSearchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      (u.displayName && u.displayName.toLowerCase().includes(query)) ||
      (u.username && u.username.toLowerCase().includes(query)) ||
      (u.email && u.email.toLowerCase().includes(query))
    );
  });

  // 💡 סינון ערוצים בלייב
  const filteredChannels = channelsList.filter(ch => {
    const query = channelSearchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      (ch.name && ch.name.toLowerCase().includes(query)) ||
      (ch.description && ch.description.toLowerCase().includes(query))
    );
  });

  return (
    <div className="space-y-6 dir-rtl">
      {/* כותרת מנהל מערכת */}
      <div className="rounded-2xl bg-gradient-to-r from-red-600 to-red-800 p-6 text-white shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">🛡️ מרכז השליטה והניהול (Admin)</h1>
            <p className="mt-2 text-red-100 text-sm">
              שלום {user?.displayName || user?.username}, ברוך הבא ללוח הבקרה המרכזי של YedidNefesh.
            </p>
          </div>
          <button
            onClick={fetchAdminData}
            className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition"
          >
            🔄 רענון נתונים
          </button>
        </div>
      </div>

      {/* הודעת משוב בלייב */}
      {actionMessage.text && (
        <div className={`rounded-xl border p-4 text-sm font-semibold transition ${
          actionMessage.type === 'success' 
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
            : 'border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200'
        }`}>
          {actionMessage.text}
        </div>
      )}

      {/* לשוניות ניווט (Tabs) */}
      <div className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`px-5 py-3 text-sm font-bold border-b-2 shrink-0 transition ${
            activeTab === 'campaigns'
              ? 'border-red-600 text-red-600 dark:text-red-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          📢 אישור קמפיינים ({campaigns.length})
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`px-5 py-3 text-sm font-bold border-b-2 shrink-0 transition ${
            activeTab === 'reports'
              ? 'border-red-600 text-red-600 dark:text-red-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          🚩 טיפול בדיווחים ({reports.length})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-5 py-3 text-sm font-bold border-b-2 shrink-0 transition ${
            activeTab === 'users'
              ? 'border-red-600 text-red-600 dark:text-red-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          🚫 ניהול משתמשים ({usersList.length})
        </button>

        <button
          onClick={() => setActiveTab('channels')}
          className={`px-5 py-3 text-sm font-bold border-b-2 shrink-0 transition ${
            activeTab === 'channels'
              ? 'border-red-600 text-red-600 dark:text-red-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          📺 ניהול וחסימת ערוצים ({channelsList.length})
        </button>
      </div>

      {/* טעינה */}
      {loading ? (
        <div className="py-12 text-center text-slate-500">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-red-600 border-t-transparent" />
          <p className="mt-3 text-sm">טוען נתוני ניהול מהשרת...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: אישור קמפיינים */}
          {activeTab === 'campaigns' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">קמפיינים ממומנים הממתינים לאישור מנהל</h2>
              {campaigns.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-800">
                  אין כרגע קמפיינים חדשים הממתינים לאישור.
                </div>
              ) : (
                campaigns.map((c) => (
                  <div key={c._id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div>
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          {c.status || 'pending'}
                        </span>
                        <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{c.name || c.creative?.title || 'קמפיין פרסומי'}</h3>
                        <p className="text-xs text-slate-500">תקציב כולל: ₪{c.budgetTotal} | קישור יעד: {c.creative?.targetUrl}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleReviewCampaign(c._id, 'approved')}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                        >
                          אישור לעלייה
                        </button>
                        <button
                          onClick={() => handleReviewCampaign(c._id, 'rejected')}
                          className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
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
                        onChange={(e) => setRejectionReasons({ ...rejectionReasons, [c._id]: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none transition focus:border-red-500 dark:border-slate-800 dark:bg-slate-800 dark:text-white"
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
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">תור דיווחי משתמשים פתוחים</h2>
              {reports.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-800">
                  אין דיווחים פתוחים לטיפול כרגע.
                </div>
              ) : (
                reports.map((r) => (
                  <div key={r._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div>
                      <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-950 dark:text-red-300">
                        דיווח על {r.targetType}
                      </span>
                      <h3 className="mt-1 font-bold text-slate-900 dark:text-white">סיבה: {r.reason}</h3>
                      <p className="text-xs text-slate-500">פירוט: {r.details || 'ללא פירוט נוסף'}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleResolveReport(r._id, 'actioned')}
                        className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 transition"
                      >
                        נקט פעולה וסגור
                      </button>
                      <button
                        onClick={() => handleResolveReport(r._id, 'dismissed')}
                        className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition"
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
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">רשימת כל המשתמשים במערכת</h2>
                  <p className="text-xs text-slate-500">סה"כ משתמשים רשומים: {usersList.length}</p>
                </div>

                <div className="w-full max-w-xs">
                  <input
                    type="text"
                    placeholder={'הזיני כתובת דוא"ל של משתמש...'}
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-800">
                  {userSearchQuery ? 'לא נמצאו משתמשים התואמים את החיפוש.' : 'אין משתמשים במערכת.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredUsers.map((u) => (
                    <div
                      key={u._id}
                      className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition ${
                        u.isAccountBlocked
                          ? 'border-red-200 bg-red-50/50 dark:border-red-950 dark:bg-red-950/20'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white dark:bg-slate-200 dark:text-slate-900">
                            {(u.displayName || u.username || 'U').toUpperCase()}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            u.isAccountBlocked
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                          }`}>
                            {u.isAccountBlocked ? '🔴 חסום' : '🟢 פעיל'}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-bold text-slate-900 dark:text-white">{u.displayName || u.username}</h3>
                          <p className="text-xs text-slate-500 dir-ltr text-right">{u.email}</p>
                        </div>

                        <div className="flex flex-wrap gap-1 pt-1">
                          {(u.roles || [u.role || 'user']).map((role, idx) => (
                            <span key={idx} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                              {role}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <button
                          onClick={() => handleToggleUserBlock(u._id, u.isAccountBlocked)}
                          className={`w-full rounded-xl py-2 text-xs font-bold text-white transition ${
                            u.isAccountBlocked
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-red-600 hover:bg-red-700'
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

          {/* TAB 4: 💡 ניהול וחסימת ערוצי תוכן (Channels) */}
          {activeTab === 'channels' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">רשימת ערוצי התוכן במערכת</h2>
                  <p className="text-xs text-slate-500">סה"כ ערוצים פעילים: {channelsList.length}</p>
                </div>

                {/* תיבת סינון ערוצים בלייב */}
                <div className="w-full max-w-xs">
                  <input
                    type="text"
                    placeholder="סינון לפי שם ערוץ או תיאור..."
                    value={channelSearchQuery}
                    onChange={(e) => setChannelSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {filteredChannels.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-800">
                  {channelSearchQuery ? 'לא נמצאו ערוצים התואמים את החיפוש.' : 'אין ערוצים במערכת.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredChannels.map((ch) => (
                    <div
                      key={ch._id}
                      className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition ${
                        ch.isBlocked
                          ? 'border-red-200 bg-red-50/50 dark:border-red-950 dark:bg-red-950/20'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white shadow-sm">
                              📺
                            </span>
                            <div>
                              <h3 className="font-bold text-slate-900 dark:text-white">{ch.name}</h3>
                              <p className="text-[11px] text-slate-500">עוקבים: {ch.followersCount || 0} | צפיות: {ch.totalViews || 0}</p>
                            </div>
                          </div>

                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            ch.isBlocked
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                          }`}>
                            {ch.isBlocked ? '🔴 חסום' : '🟢 פעיל'}
                          </span>
                        </div>

                        {ch.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                            {ch.description}
                          </p>
                        )}
                      </div>

                      {/* כפתור חסימת/שחרור ערוץ */}
                      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <button
                          onClick={() => handleToggleChannelBlock(ch._id, ch.isBlocked)}
                          className={`w-full rounded-xl py-2 text-xs font-bold text-white transition ${
                            ch.isBlocked
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-red-600 hover:bg-red-700'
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
    </div>
  );
};

export default AdminDashboard;