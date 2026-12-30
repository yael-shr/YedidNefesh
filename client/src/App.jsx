// src/App.jsx
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './hooks/useAuth.js';
import { ProtectedRoute } from './components/Guards/ProtectedRoute';
import { RoleGuard } from './components/Guards/RoleGuard';
import Logo from './components/common/Logo';
import ThemeToggle from './components/common/ThemeToggle';
import LanguageToggle from './components/common/LanguageToggle';
import NotificationBell from './components/notifications/NotificationBell.jsx';
import { getMySubscriptions } from './services/subscriptionService';

// עמודים קיימים
import HomePage from './pages/HomePage';
import ChannelPage from './pages/ChannelPage';
import PublishVideoPage from './pages/PublishVideoPage';
import WatchPage from './pages/WatchPage';
import NotificationsPage from './pages/NotificationsPage';
import HistoryPage from './pages/HistoryPage';
import FavoritesPage from './pages/FavoritesPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';

// עמודי אימות, פרופיל ושורטס
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import ShortsPage from './pages/ShortsPage';

// טעינה עצלנית לעמוד מפרסמים
const AdvertiserDashboard = lazy(() => import('./pages/AdvertiserDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

// רכיב טעינה ל-Suspense
const RouteLoading = () => (
  <div className="flex min-h-[50vh] items-center justify-center text-slate-500">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-red-600" />
  </div>
);

// סרגל ניווט עליון דינמי
const Navigation = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [isPersonalMenuOpen, setIsPersonalMenuOpen] = useState(false);
  
  const personalMenuRef = useRef(null);
  const personalMenuButtonRef = useRef(null);
  const personalMenuCloseRef = useRef(null);

  const [subscribedChannels, setSubscribedChannels] = useState([]);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(true);

  // זיהוי הרשאות
  const isAdmin =
    user?.role === 'admin' ||
    (Array.isArray(user?.roles) && user.roles.includes('admin'));

  const canPublish =
    (user?.hasChannel && user?.channelId) ||
    user?.role === 'admin' ||
    user?.roles?.includes('admin');

  const closePersonalMenu = useCallback(() => {
    setIsPersonalMenuOpen(false);
    personalMenuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isPersonalMenuOpen) return undefined;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closePersonalMenu();
        return;
      }
      if (event.key === 'Tab') {
        const focusableElements = personalMenuRef.current?.querySelectorAll(
          'a[href], button:not([disabled])'
        );
        if (!focusableElements?.length) return;
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    personalMenuCloseRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [closePersonalMenu, isPersonalMenuOpen]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    let active = true;
    const loadSubscriptions = async () => {
      setSubscriptionsLoading(true);
      try {
        const channels = await getMySubscriptions();
        if (active) setSubscribedChannels(Array.isArray(channels) ? channels : []);
      } catch {
        if (active) setSubscribedChannels([]);
      } finally {
        if (active) setSubscriptionsLoading(false);
      }
    };

    loadSubscriptions();
    window.addEventListener('subscriptions:changed', loadSubscriptions);
    return () => {
      active = false;
      window.removeEventListener('subscriptions:changed', loadSubscriptions);
    };
  }, [isAuthenticated]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-stone-200/80 bg-white/95 backdrop-blur-md transition-colors duration-200 dark:border-slate-800/60 dark:bg-[#090D1A]/95">
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* צד ימין: לוגו ומגירת תפריט */}
          <div className="flex shrink-0 items-center gap-3">
            {isAuthenticated && (
              <button
                ref={personalMenuButtonRef}
                type="button"
                onClick={() => setIsPersonalMenuOpen(true)}
                aria-label={t('nav.menu')}
                aria-expanded={isPersonalMenuOpen}
                aria-controls="personal-navigation-menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 shadow-sm transition hover:bg-slate-200 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            )}
            <Logo />
          </div>

          {/* אמצע: שורת חיפוש */}
          <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:flex">
            <div className="flex w-full items-center overflow-hidden rounded-full border border-slate-300 bg-slate-50 transition focus-within:border-slate-500 focus-within:ring-2 focus-within:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-slate-400 dark:focus-within:ring-slate-400/15">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('nav.searchPlaceholder')}
                className="w-full bg-transparent px-4 py-1.5 text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-slate-100 dark:placeholder-slate-500"
              />
              <button
                type="submit"
                aria-label={t('nav.search')}
                className="flex h-9 items-center justify-center border-r border-slate-200 bg-slate-100 px-4 text-slate-600 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-700/60 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
                </svg>
              </button>
            </div>
          </form>

          {/* צד שמאל: מצב כהה/בהיר, התראות, יצירה ופרופיל */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <LanguageToggle />
            {isAuthenticated ? (
              <>
                {/* כפתור דשבורד מנהל (מוצג למנהלי מערכת בלבד) */}
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-[#92400E] shadow-xs transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                  >
                    <span>🛡️</span>
                    <span>{t('nav.adminDashboard')}</span>
                  </Link>
                )}

                <NotificationBell />

                {canPublish && (
                  <Link
                    to="/publish"
                    className="rounded-full bg-[#D81B45] px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B01235] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81B45]"
                  >
                    + {t('nav.create')}
                  </Link>
                )}

                {/* פרופיל */}
                <div className="group relative">
                  <Link
                    to="/profile"
                    className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white dark:bg-slate-200 dark:text-slate-900">
                      {user?.displayName?.[0]?.toUpperCase() || 'U'}
                    </span>
                    <span className="hidden sm:inline">{user?.displayName || t('nav.profile')}</span>
                  </Link>
                  <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100">
                    <div className="w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                      {user?.hasChannel && user?.channelId && (
                        <Link
                          to={`/channel/${user.channelId}`}
                          className="mt-1 block rounded-lg px-3 py-2 text-right text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          {t('nav.myChannel')}
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={logout}
                        className="mt-1 block w-full rounded-lg px-3 py-2 text-right text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                      >
                        {t('nav.logout')}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
                >
                  {t('nav.register')}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* מגירת התפריט האישי (Sidebar) */}
      {isAuthenticated && (
        <>
          <button
            type="button"
            tabIndex={isPersonalMenuOpen ? 0 : -1}
            aria-label={t('common.close')}
            aria-hidden={!isPersonalMenuOpen}
            onClick={closePersonalMenu}
            className={`fixed inset-0 z-[60] bg-black/50 transition-opacity duration-300 ${
              isPersonalMenuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          />
          <aside
            ref={personalMenuRef}
            id="personal-navigation-menu"
            role="dialog"
            aria-modal={isPersonalMenuOpen}
            aria-label={t('nav.menu')}
            aria-hidden={!isPersonalMenuOpen}
            className={`fixed inset-y-0 z-[70] flex h-dvh w-80 max-w-[85vw] flex-col border-stone-200 bg-slate-50 shadow-2xl transition-transform duration-300 ease-out dark:border-slate-800 dark:bg-slate-950 ${
              i18n.language === 'en'
                ? `left-0 border-r ${isPersonalMenuOpen ? 'translate-x-0' : '-translate-x-full'}`
                : `right-0 border-l ${isPersonalMenuOpen ? 'translate-x-0' : 'translate-x-full'}`
            }`}
          >
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-slate-800">
              <Logo onClick={closePersonalMenu} />
              <button
                ref={personalMenuCloseRef}
                type="button"
                onClick={closePersonalMenu}
                aria-label={t('common.close')}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-stone-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-[#1D2840] dark:hover:text-white"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <nav aria-label={t('nav.menu')} className="flex-1 space-y-1 overflow-y-auto p-4">
              <Link
                to="/history"
                onClick={closePersonalMenu}
                className="block rounded-xl px-4 py-3 text-right text-sm font-medium text-[#0F172A] transition hover:bg-stone-100 dark:text-slate-100 dark:hover:bg-[#1D2840]"
              >
                {t('nav.history')}
              </Link>
              <Link
                to="/favorites"
                onClick={closePersonalMenu}
                className="block rounded-xl px-4 py-3 text-right text-sm font-medium text-[#0F172A] transition hover:bg-stone-100 dark:text-slate-100 dark:hover:bg-[#1D2840]"
              >
                {t('nav.favorites')}
              </Link>
              <div className="mt-3 border-t border-stone-200 pt-3 dark:border-slate-800">
                <div className="mb-2 flex items-center justify-between px-4">
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    {t('nav.subscriptions')}
                  </h3>
                  <Link
                    to="/profile"
                    onClick={closePersonalMenu}
                    className="text-xs font-semibold text-[#D81B45] hover:underline"
                  >
                    {t('nav.showAll')}
                  </Link>
                </div>
                {subscriptionsLoading ? (
                  <p className="px-4 py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {t('nav.loadingSubscriptions')}
                  </p>
                ) : subscribedChannels.length === 0 ? (
                  <p className="mx-4 rounded-xl border border-dashed border-stone-300 px-3 py-4 text-center text-xs leading-5 text-[#64748B] dark:border-slate-700 dark:text-[#94A3B8]">
                    {t('nav.noSubscriptions')}
                  </p>
                ) : (
                  <div className="space-y-1">
                    {subscribedChannels.map((channel) => (
                      <Link
                        key={channel._id}
                        to={`/channel/${channel._id}`}
                        onClick={closePersonalMenu}
                        className="flex items-center gap-3 rounded-xl px-4 py-2.5 transition hover:bg-stone-100 dark:hover:bg-[#1D2840]"
                      >
                        {channel.avatarUrl ? (
                          <img
                            src={channel.avatarUrl}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D81B45] text-sm font-bold text-white">
                            {channel.name?.[0]?.toUpperCase() || 'ער'}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#0F172A] dark:text-slate-100">
                            {channel.name}
                          </p>
                          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                            {Number(channel.followersCount || 0).toLocaleString('he-IL')} עוקבים
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </nav>
          </aside>
        </>
      )}
    </>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

function AppContent() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

function AppShell() {
  const { i18n } = useTranslation();
  const [categoryBar, setCategoryBar] = useState(null);

  useEffect(() => {
    const language = i18n.language === 'en' ? 'en' : 'he';
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'he' ? 'rtl' : 'ltr';
  }, [i18n.language]);

  return (
    <div
      dir={i18n.language === 'en' ? 'ltr' : 'rtl'}
      className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100"
    >
      <Navigation />
      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
        <Suspense fallback={<RouteLoading />}>
          <Routes>
            {/* נתיבים ציבוריים */}
            <Route
              path="/"
              element={<HomePage onCategoryBarChange={setCategoryBar} />}
            />
            <Route path="/shorts" element={<ShortsPage />} />
            <Route path="/channel/:id" element={<ChannelPage />} />
            <Route path="/watch/:videoId" element={<WatchPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

            {/* נתיבים מוגנים */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedRoute>
                  <HistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/favorites"
              element={
                <ProtectedRoute>
                  <FavoritesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/publish"
              element={
                <ProtectedRoute>
                  <PublishVideoPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/advertiser"
              element={
                <RoleGuard>
                  <AdvertiserDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}

export default App;