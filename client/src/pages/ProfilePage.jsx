import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { updateMeApi, getMeApi } from '../services/userService';
import { createBusinessProfile } from '../services/businessService';
import CreateChannelModal from '../components/channels/CreateChannelModal';
import { getMySubscriptions } from '../services/subscriptionService';

export const ProfilePage = () => {
  const { t, i18n } = useTranslation();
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
  const [subscribedChannels, setSubscribedChannels] = useState([]);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadSubscriptions = async () => {
      try {
        const channels = await getMySubscriptions();
        if (active) {
          setSubscribedChannels(Array.isArray(channels) ? channels : []);
        }
      } catch {
        if (active) setSubscribedChannels([]);
      } finally {
        if (active) setSubscriptionsLoading(false);
      }
    };

    loadSubscriptions();

    return () => {
      active = false;
    };
  }, []);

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
      setMessage(i18n.language === 'en'
        ? 'Profile updated successfully.'
        : 'הפרופיל עודכן בהצלחה!');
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
  setMessage(i18n.language === 'en'
    ? 'Business profile activated. You can now access the advertiser dashboard.'
    : 'הפרופיל העסקי הופעל בהצלחה! עכשיו יש לך גישה לדשבורד מפרסם.');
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
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-10">
      {/* כרטיס כותרת פרופיל */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm transition-colors dark:border-slate-800/60 dark:bg-[#161F33]">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#D81B45] text-2xl font-bold text-white shadow-sm shadow-[#D81B45]/25">
              {avatarInitial}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0F172A] dark:text-white">
                {user?.displayName || user?.username}
              </h1>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                @{user?.username} • {user?.email}
              </p>
              {user?.roles?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {user.roles.map((role) => (
                    <span
                      key={role}
                      className="rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300"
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
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-stone-200/70 pt-4 dark:border-slate-800/60">
          <div className="flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3.5 py-1.5 text-xs dark:border-slate-700/80 dark:bg-[#0F1629]">
            <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
              {i18n.language === 'en' ? 'Creator channel:' : 'ערוץ יוצר:'}
            </span>
            {user?.hasChannel ? (
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {i18n.language === 'en' ? 'Active' : 'פעיל'}
              </span>
            ) : (
              <span className="text-[#64748B] dark:text-[#94A3B8]">
                {i18n.language === 'en' ? 'Not open' : 'לא פתוח'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3.5 py-1.5 text-xs dark:border-slate-700/80 dark:bg-[#0F1629]">
            <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
              {i18n.language === 'en' ? 'Business profile:' : 'פרופיל עסקי:'}
            </span>
            {user?.hasBusinessProfile ? (
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {i18n.language === 'en' ? 'Active' : 'פעיל'}
              </span>
            ) : (
              <span className="text-[#64748B] dark:text-[#94A3B8]">
                {i18n.language === 'en' ? 'Not open' : 'לא פתוח'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* הודעת הצלחה / שגיאה */}
      {message && (
        <div
          className={`rounded-2xl border p-4 text-sm font-medium ${
            isError
              ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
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
            className="rounded-full bg-[#D81B45] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
          >
            + {i18n.language === 'en' ? 'Open creator channel' : 'פתיחת ערוץ יוצר תוכן'}
          </button>
        )}

        {user?.hasBusinessProfile ? (
          <button
            type="button"
            onClick={() => navigate('/advertiser')}
            className="rounded-full bg-[#D81B45] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
          >
            {i18n.language === 'en' ? 'Go to advertiser dashboard' : 'מעבר לדשבורד מפרסם'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowBusinessForm(!showBusinessForm)}
            className="rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] shadow-xs transition hover:bg-stone-100 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:hover:bg-[#1D2840]"
          >
            {showBusinessForm
              ? (i18n.language === 'en' ? 'Cancel business profile setup' : 'ביטול פתיחת פרופיל עסקי')
              : (i18n.language === 'en' ? 'Activate advertiser profile' : 'הפעלת פרופיל עסקי למפרסם')}
          </button>
        )}
      </div>

      <section className="space-y-4 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            {t('profile.subscribedChannels')}
          </h2>
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {subscribedChannels.length}
          </span>
        </div>

        {subscriptionsLoading ? (
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            {i18n.language === 'en'
              ? 'Loading subscribed channels...'
              : (i18n.language === 'en' ? 'Loading subscribed channels...' : 'טוען ערוצים במעקב...')}
          </p>
        ) : subscribedChannels.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-[#64748B] dark:border-slate-700 dark:text-[#94A3B8]">
            {i18n.language === 'en'
              ? 'You have not followed any channels yet.'
              : (i18n.language === 'en'
                ? 'You have not followed any channels yet.'
                : 'עדיין לא עקבת אחר ערוצים.')}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subscribedChannels.map((channel) => (
              <Link
                key={channel._id}
                to={`/channel/${channel._id}`}
                className="flex items-center gap-3 rounded-2xl border border-stone-200 p-4 transition hover:border-[#D81B45]/40 hover:bg-stone-50 dark:border-slate-800/80 dark:hover:bg-[#1D2840]"
              >
                {channel.avatarUrl ? (
                  <img
                    src={channel.avatarUrl}
                    alt=""
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D81B45] text-lg font-bold text-white">
                    {channel.name?.[0]?.toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#0F172A] dark:text-white">
                    {channel.name}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {Number(channel.followersCount || 0).toLocaleString(i18n.language === 'en' ? 'en-US' : 'he-IL')}
                    {' '}
                    {i18n.language === 'en' ? 'subscribers' : 'עוקבים'}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
      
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
          className="space-y-4 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm transition-colors dark:border-slate-800/60 dark:bg-[#161F33]"
        >
          <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
            {i18n.language === 'en'
              ? 'Business profile setup'
              : 'הגדרת פרופיל עסקי למפרסם'}
          </h3>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              {i18n.language === 'en' ? 'Business / organization name' : 'שם העסק / העמותה'}
            </label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              {i18n.language === 'en' ? 'Business ID' : 'מספר ח.פ / ע.מ'}
            </label>
            <input
              type="text"
              required
              value={businessIdNumber}
              onChange={(e) => setBusinessIdNumber(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              {i18n.language === 'en' ? 'Contact email' : 'אימייל ליצירת קשר'}
            </label>
            <input
              type="email"
              required
              dir="ltr"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={businessLoading}
              className="rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-50"
            >
              {businessLoading
                ? (i18n.language === 'en' ? 'Activating...' : 'מפעיל...')
                : (i18n.language === 'en' ? 'Activate business profile' : 'הפעל פרופיל עסקי')}
            </button>
          </div>
        </form>
      )}

      {/* טופס עריכת פרופיל אישי */}
      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm transition-colors dark:border-slate-800/60 dark:bg-[#161F33]"
      >
        <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">{t('profile.editProfile')}</h2>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
            {t('profile.displayName')}
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
            {t('profile.bio')}
          </label>
          <textarea
            rows="4"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={i18n.language === 'en'
              ? 'Tell us a little about yourself...'
              : 'ספרו קצת על עצמכם...'}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
          />
        </div>

        <div className="flex justify-end border-t border-stone-200/70 pt-4 dark:border-slate-800/60">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-[#D81B45] px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-50"
          >
            {saving ? t('common.saving') : t('profile.saveChanges')}
          </button>
        </div>
      </form>
    </div>
  );
};