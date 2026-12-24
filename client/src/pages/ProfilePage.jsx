import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { updateMeApi, getMeApi } from '../services/userService';
import { createBusinessProfile } from '../services/businessService';
import CreateChannelModal from '../components/channels/CreateChannelModal';

export const ProfilePage = () => {
  const { user, updateUserState } = useAuth();
  const navigate = useNavigate();

  // 1. State לעריכת פרטים אישיים
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  // 2. State לפתיחת מודאל ערוץ יוצר
  const [isCreateChannelOpen, setIsCreateChannelOpen] = useState(false);

  // 3. State להפעלת פרופיל עסקי
  const [showBusinessForm, setShowBusinessForm] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [businessIdNumber, setBusinessIdNumber] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [businessLoading, setBusinessLoading] = useState(false);

  // טיפול בשמירת פרטים אישיים
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setIsError(false);

    try {
      await updateMeApi({ displayName, bio });
      const freshUser = await getMeApi();
      updateUserState(freshUser);
      setMessage('הפרופיל עודכן בהצלחה!');
    } catch (err) {
      setIsError(true);
      setMessage(err.response?.data?.error?.message || 'שגיאה בעדכון הפרופיל');
    } finally {
      setSaving(false);
    }
  };

  // טיפול בהפעלת פרופיל עסקי
  const handleCreateBusiness = async (e) => {
    e.preventDefault();
    setBusinessLoading(true);
    setMessage('');
    setIsError(false);

  try {
  await createBusinessProfile({ companyName, businessIdNumber, contactEmail });
  const freshUser = await getMeApi();
  updateUserState(freshUser);
  setShowBusinessForm(false);
  setMessage('הפרופיל העסקי הופעל בהצלחה! עכשיו יש לך גישה לדשבורד מפרסם.');
  navigate('/advertiser');
} catch (err) {
  setIsError(true);
  setMessage(err.response?.data?.error?.message || 'שגיאה בהפעלת הפרופיל העסקי');
} finally {
  setBusinessLoading(false);
}
  };

  const avatarInitial = (user?.displayName || user?.username || 'U')[0].toUpperCase();

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      {/* כרטיס כותרת פרופיל */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slate-900 text-2xl font-bold text-white shadow-sm dark:bg-white dark:text-slate-900">
              {avatarInitial}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {user?.displayName || user?.username}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                @{user?.username} • {user?.email}
              </p>
              {user?.roles?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {user.roles.map((role) => (
                    <span
                      key={role}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* סטטוסים: ערוץ יוצר ופרופיל עסקי */}
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800/60">
            <span className="font-semibold text-slate-700 dark:text-slate-300">ערוץ יוצר:</span>
            {user?.hasChannel ? (
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">פעיל</span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">לא פתוח</span>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800/60">
            <span className="font-semibold text-slate-700 dark:text-slate-300">פרופיל עסקי:</span>
            {user?.hasBusinessProfile ? (
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">פעיל</span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">לא פתוח</span>
            )}
          </div>
        </div>
      </div>

      {/* הודעת הצלחה / שגיאה */}
      {message && (
        <div
          className={`rounded-xl border p-4 text-sm font-medium ${
            isError
              ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400'
          }`}
        >
          {message}
        </div>
      )}

      {/* כפתורי פעולה: פתיחת ערוץ / פרופיל עסקי ודשבורד מפרסם */}
<div className="flex flex-wrap gap-3">
  {!user?.hasChannel && (
    <button
      type="button"
      onClick={() => setIsCreateChannelOpen(true)}
      className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
    >
      + פתיחת ערוץ יוצר תוכן
    </button>
  )}

  {user?.hasBusinessProfile ? (
    <button
      type="button"
      onClick={() => navigate('/advertiser')}
      className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
    >
      מעבר לדשבורד מפרסם
    </button>
  ) : (
    <button
      type="button"
      onClick={() => setShowBusinessForm(!showBusinessForm)}
      className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
    >
      {showBusinessForm ? 'ביטול פתיחת פרופיל עסקי' : 'הפעלת פרופיל עסקי למפרסם'}
    </button>
  )}
</div>
      
      {/* מודאל פתיחת ערוץ */}
      <CreateChannelModal
        isOpen={isCreateChannelOpen}
        onClose={() => setIsCreateChannelOpen(false)}
        onChannelCreated={async (newChannel) => {
          setIsCreateChannelOpen(false);
          const freshUser = await getMeApi();
          updateUserState(freshUser);
          if (newChannel?._id) {
            navigate(`/channel/${newChannel._id}`);
          }
        }}
      />

      {/* טופס הפעלת פרופיל עסקי */}
      {showBusinessForm && (
        <form
          onSubmit={handleCreateBusiness}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            הגדרת פרופיל עסקי למפרסם
          </h3>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              שם העסק / העמותה
            </label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-slate-400 dark:focus:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              מספר ח.פ / ע.מ
            </label>
            <input
              type="text"
              required
              value={businessIdNumber}
              onChange={(e) => setBusinessIdNumber(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-slate-400 dark:focus:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              אימייל ליצירת קשר
            </label>
            <input
              type="email"
              required
              dir="ltr"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-left text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-slate-400 dark:focus:bg-slate-800"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={businessLoading}
              className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              {businessLoading ? 'מפעיל...' : 'הפעל פרופיל עסקי'}
            </button>
          </div>
        </form>
      )}

      {/* טופס עריכת פרופיל אישי */}
      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">עריכת פרטי פרופיל</h2>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
            שם תצוגה
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-slate-400 dark:focus:bg-slate-800"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
            אודות (Bio)
          </label>
          <textarea
            rows="4"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="ספרו קצת על עצמכם..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500 dark:focus:border-slate-400 dark:focus:bg-slate-800"
          />
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
          >
            {saving ? 'שומר...' : 'שמור שינויים'}
          </button>
        </div>
      </form>
    </div>
  );
};