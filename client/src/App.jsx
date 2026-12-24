import { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthModal } from './components/auth/AuthModal.jsx';
import { ProtectedRoute } from './components/Guards/ProtectedRoute';
import { RoleGuard } from './components/Guards/RoleGuard';
import NotificationBell from './components/NotificationBell';
import Logo from './components/common/Logo';
import ThemeToggle from './components/common/ThemeToggle';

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
import AdminDashboard from './pages/AdminDashboard';
import AdvertiserDashboard from './pages/AdvertiserDashboard';
// עמודי אימות ופרופיל
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';

// סרגל ניווט עליון דינמי
const Navigation = ({ categoryBar }) => {
  const { user, logout, isAuthenticated, isAdmin: contextIsAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  // בדיקת הרשאת Admin מקיפה בשרת/לקוח
  const isAdmin =
    contextIsAdmin ||
    user?.role === 'admin' ||
    (Array.isArray(user?.roles) && user.roles.includes('admin'));

  const canPublish =
    (user?.hasChannel && user?.channelId) || isAdmin;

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
    <header className="sticky top-0 z-40 w-full border-b border-stone-200/80 bg-white/95 backdrop-blur-md transition-colors duration-200 dark:border-slate-800/60 dark:bg-[#090D1A]/95">
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

        {/* צד ימין: לוגו */}
        <div className="flex shrink-0 items-center">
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

              <Link
                to="/history"
                className="hidden rounded-full border border-stone-200/80 bg-white px-3.5 py-1.5 text-sm font-medium text-[#475569] shadow-xs transition hover:bg-stone-100 hover:text-[#0F172A] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white lg:inline-block"
              >
                היסטוריית צפייה
              </Link>

              <Link
                to="/favorites"
                className="hidden rounded-full border border-stone-200/80 bg-white px-3.5 py-1.5 text-sm font-medium text-[#475569] shadow-xs transition hover:bg-stone-100 hover:text-[#0F172A] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white lg:inline-block"
              >
                מועדפים
              </Link>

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
  );
};

function App() {
  const [categoryBar, setCategoryBar] = useState(null);

  return (
    <AuthProvider>
      <BrowserRouter>
        <div
          dir="rtl"
          className="min-h-screen bg-[#FAFAF9] text-[#0F172A] transition-colors duration-200 dark:bg-[#0B1120] dark:text-white"
        >
          <Navigation categoryBar={categoryBar} />

          <main className="w-full px-4 py-6 sm:px-6 lg:px-8">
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
          </main>
        </div>
      </BrowserRouter>

      <AuthModal />
    </AuthProvider>
  );
}

export default App;