import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';

import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './hooks/useAuth';
import { AuthModal } from './components/auth/AuthModal.jsx';
import { ProtectedRoute } from './components/Guards/ProtectedRoute';
import { RoleGuard } from './components/Guards/RoleGuard';
import NotificationBell from './components/notifications/NotificationBell';
import Logo from './components/common/Logo';
import ThemeToggle from './components/common/ThemeToggle';
import { getMySubscriptions } from './services/subscriptionService';

const HomePage = lazy(() => import('./pages/HomePage'));
const ChannelPage = lazy(() => import('./pages/ChannelPage'));
const PublishVideoPage = lazy(() => import('./pages/PublishVideoPage'));
const WatchPage = lazy(() => import('./pages/WatchPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdvertiserDashboard = lazy(() => import('./pages/AdvertiserDashboard'));
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({ default: module.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((module) => ({ default: module.ProfilePage }))
);

function RouteLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D81B45] border-t-transparent" />
    </div>
  );
}

// סרגל ניווט עליון דינמי
const Navigation = ({ categoryBar }) => {
  const { user, logout, isAuthenticated, isAdmin: contextIsAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [isPersonalMenuOpen, setIsPersonalMenuOpen] = useState(false);
  const personalMenuRef = useRef(null);
  const personalMenuButtonRef = useRef(null);
  const personalMenuCloseRef = useRef(null);
  const [subscribedChannels, setSubscribedChannels] = useState([]);
  const [subscriptionsLoading, setSubscriptionsLoading] = useState(true);
  const closePersonalMenu = useCallback(() => {
    setIsPersonalMenuOpen(false);
    personalMenuButtonRef.current?.focus();
  }, []);

  // בדיקת הרשאת Admin מקיפה בשרת/לקוח
  const isAdmin =
    contextIsAdmin ||
    user?.role === 'admin' ||
    (Array.isArray(user?.roles) && user.roles.includes('admin'));

  const canPublish =
    (user?.hasChannel && user?.channelId) || isAdmin;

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
    if (!isAuthenticated) {
      return undefined;
    }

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

        {/* צד ימין: לוגו */}
        <div className="flex shrink-0 items-center gap-3">
          {isAuthenticated && (
            <button
              ref={personalMenuButtonRef}
              type="button"
              onClick={() => setIsPersonalMenuOpen(true)}
              aria-label="פתח תפריט אישי"
              aria-expanded={isPersonalMenuOpen}
              aria-controls="personal-navigation-menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200/80 bg-white text-[#475569] shadow-xs transition hover:bg-stone-100 hover:text-[#0F172A] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-slate-300 dark:hover:bg-[#1D2840] dark:hover:text-white"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}
          <Logo />
        </div>

        {/* אמצע: שורת חיפוש */}
        <form onSubmit={handleSearch} className="hidden max-w-lg flex-1 md:flex">
          <div className="flex w-full items-center overflow-hidden rounded-full border border-stone-200 bg-stone-50 shadow-xs transition focus-within:border-[#D81B45]/60 focus-within:ring-2 focus-within:ring-[#D81B45]/15 dark:border-slate-800/80 dark:bg-[#141C2F] dark:focus-within:border-[#D81B45]/60 dark:focus-within:ring-[#D81B45]/20">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="חיפוש הרצאות, מרצים או נושאים..."
              className="w-full bg-transparent px-4 py-2 text-sm text-[#0F172A] placeholder-[#64748B] outline-none dark:text-white dark:placeholder-[#94A3B8]"
            />
            <button
              type="submit"
              aria-label="חיפוש"
              className="flex h-9 items-center justify-center border-r border-stone-200 bg-stone-100 px-4 text-[#475569] transition hover:bg-stone-200 hover:text-[#0F172A] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8] dark:hover:bg-[#1E2A45] dark:hover:text-white"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
              </svg>
            </button>
          </div>
        </form>

        {/* צד שמאל: כפתורי פעולה למשתמש */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <ThemeToggle />

          {isAuthenticated ? (
            <>
              {/* כפתור בולט למנהל מערכת בלבד למעלה */}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-[#92400E] shadow-xs transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                >
                  <span>🛡️</span>
                  <span>דשבורד מנהל</span>
                </Link>
              )}

              <NotificationBell />

              {canPublish && (
                <Link
                  to="/publish"
                  className="rounded-full bg-[#D81B45] px-4 py-1.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
                >
                  + יצירה
                </Link>
              )}

              {/* פרופיל + תפריט נפתח במעבר עכבר (הערוץ שלי + התנתק) */}
              <div className="group relative">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-full border border-stone-200/80 bg-white px-3 py-1.5 text-sm font-medium text-[#0F172A] shadow-xs transition hover:bg-stone-100 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-white dark:hover:bg-[#1D2840]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D81B45] text-xs font-bold text-white">
                    {user?.displayName?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <span className="hidden sm:inline">{user?.displayName || 'פרופיל'}</span>
                </Link>

                <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="w-48 rounded-2xl border border-stone-200/80 bg-white p-1.5 shadow-lg dark:border-slate-800/80 dark:bg-[#161F33] dark:shadow-2xl">
                    {user?.hasChannel && user?.channelId && (
                      <Link
                        to={`/channel/${user.channelId}`}
                        className="block rounded-xl px-3 py-2 text-right text-sm font-medium text-[#0F172A] transition hover:bg-stone-100 dark:text-slate-100 dark:hover:bg-[#1D2840]"
                      >
                        הערוץ שלי
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={logout}
                      className="mt-1 block w-full rounded-xl px-3 py-2 text-right text-sm font-medium text-[#D81B45] transition hover:bg-[#D81B45]/10 dark:text-rose-400 dark:hover:bg-[#D81B45]/15"
                    >
                      התנתק
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full border border-stone-200/80 bg-white px-4 py-1.5 text-sm font-medium text-[#0F172A] shadow-xs transition hover:bg-stone-100 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-slate-100 dark:hover:bg-[#1D2840]"
              >
                התחברות
              </Link>

              <Link
                to="/register"
                className="rounded-full bg-[#D81B45] px-4 py-1.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
              >
                הרשמה
              </Link>
            </>
          )}
        </div>
      </div>
{categoryBar && (
  <div className="border-t border-stone-200/60 bg-white/95 dark:border-slate-800/60 dark:bg-[#090D1A]/95">
    <div className="flex w-full justify-center px-4 sm:px-6 lg:px-8">
      {categoryBar}
    </div>
  </div>
)}
    </header>
    {isAuthenticated && (
      <>
        <button
          type="button"
          tabIndex={isPersonalMenuOpen ? 0 : -1}
          aria-label="סגור תפריט אישי"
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
          aria-label="תפריט אישי"
          aria-hidden={!isPersonalMenuOpen}
          inert={!isPersonalMenuOpen}
          className={`fixed inset-y-0 right-0 z-[70] flex h-dvh w-80 max-w-[85vw] flex-col border-l border-stone-200 bg-white shadow-2xl transition-transform duration-300 ease-out dark:border-slate-800 dark:bg-[#0F1629] ${
            isPersonalMenuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-slate-800">
            <Logo onClick={closePersonalMenu} />
            <button
              ref={personalMenuCloseRef}
              type="button"
              onClick={closePersonalMenu}
              aria-label="סגור תפריט אישי"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-stone-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-[#1D2840] dark:hover:text-white"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <nav aria-label="קישורים אישיים" className="flex-1 space-y-1 overflow-y-auto p-4">
            <Link
              to="/history"
              onClick={closePersonalMenu}
              className="block rounded-xl px-4 py-3 text-right text-sm font-medium text-[#0F172A] transition hover:bg-stone-100 dark:text-slate-100 dark:hover:bg-[#1D2840]"
            >
              היסטוריית צפייה
            </Link>
            <Link
              to="/favorites"
              onClick={closePersonalMenu}
              className="block rounded-xl px-4 py-3 text-right text-sm font-medium text-[#0F172A] transition hover:bg-stone-100 dark:text-slate-100 dark:hover:bg-[#1D2840]"
            >
              מועדפים
            </Link>
            <div className="mt-3 border-t border-stone-200 pt-3 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between px-4">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  ערוצים במעקב
                </h3>
                <Link
                  to="/profile"
                  onClick={closePersonalMenu}
                  className="text-xs font-semibold text-[#D81B45] hover:underline"
                >
                  הצג הכל
                </Link>
              </div>
              {subscriptionsLoading ? (
                <p className="px-4 py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  טוען ערוצים...
                </p>
              ) : subscribedChannels.length === 0 ? (
                <p className="mx-4 rounded-xl border border-dashed border-stone-300 px-3 py-4 text-center text-xs leading-5 text-[#64748B] dark:border-slate-700 dark:text-[#94A3B8]">
                  עקוב אחר ערוצים כדי לראות אותם כאן.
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
  const [categoryBar, setCategoryBar] = useState(null);

  return (
    <>
        <div
          dir="rtl"
          className="min-h-screen bg-[#FAFAF9] text-[#0F172A] transition-colors duration-200 dark:bg-[#0B1120] dark:text-white"
        >
          <Navigation categoryBar={categoryBar} />

          <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
              <Suspense fallback={<RouteLoading />}>
                <Routes>
              {/* נתיבים ציבוריים */}
              <Route
                path="/"
                element={<HomePage onCategoryBarChange={setCategoryBar} />}
              />
              <Route path="/channel/:id" element={<ChannelPage />} />
              <Route path="/watch/:videoId" element={<WatchPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

              {/* נתיבים מוגנים (נדרשת התחברות) */}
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
                  <RoleGuard allowCreatorOrAdmin>
                    <PublishVideoPage />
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
              <Route
  path="/advertiser"
  element={
    <RoleGuard requireBusinessProfile>
      <AdvertiserDashboard />
    </RoleGuard>
  }
/>
                </Routes>
              </Suspense>
            </main>
        </div>
      <AuthModal />
    </>
  );
}

export default App;