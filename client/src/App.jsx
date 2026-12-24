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
    <header className="sticky top-0 z-40 w-full bg-white transition-colors duration-200 dark:bg-slate-950">
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6">

        {/* צד ימין: לוגו */}
        <div className="flex shrink-0 items-center">
          <Logo />
        </div>

        {/* אמצע: שורת חיפוש */}
        <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:flex">
          <div className="flex w-full items-center overflow-hidden rounded-full border border-slate-300 bg-slate-50 transition focus-within:border-slate-500 focus-within:ring-2 focus-within:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-slate-400 dark:focus-within:ring-slate-400/15">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="חיפוש הרצאות, מרצים או נושאים..."
              className="w-full bg-transparent px-4 py-1.5 text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-slate-100 dark:placeholder-slate-500"
            />
            <button
              type="submit"
              aria-label="חיפוש"
              className="flex h-9 items-center justify-center border-r border-slate-200 bg-slate-100 px-4 text-slate-600 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-700/60 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
              </svg>
            </button>
          </div>
        </form>

        {/* צד שמאל: כפתורי פעולה למשתמש */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle />

          {isAuthenticated ? (
            <>
              {/* כפתור בולט למנהל מערכת בלבד למעלה */}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900 shadow-sm transition hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/80 dark:text-amber-200 dark:hover:bg-amber-900"
                >
                  <span>🛡️</span>
                  <span>דשבורד מנהל</span>
                </Link>
              )}

              <NotificationBell />

              <Link
                to="/history"
                className="hidden rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:inline-block"
              >
                היסטוריית צפייה
              </Link>

              <Link
                to="/favorites"
                className="hidden rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:inline-block"
              >
                מועדפים
              </Link>

              {canPublish && (
                <Link
                  to="/publish"
                  className="rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100 dark:border-slate-600 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                >
                  + יצירה
                </Link>
              )}

              {/* פרופיל + תפריט נפתח במעבר עכבר (הערוץ שלי + התנתק) */}
              <div className="group relative">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white dark:bg-slate-200 dark:text-slate-900">
                    {user?.displayName?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <span className="hidden sm:inline">{user?.displayName || 'פרופיל'}</span>
                </Link>

                <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                    {user?.hasChannel && user?.channelId && (
                      <Link
                        to={`/channel/${user.channelId}`}
                        className="block rounded-lg px-3 py-2 text-right text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        הערוץ שלי
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={logout}
                      className="mt-1 block w-full rounded-lg px-3 py-2 text-right text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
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
                className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                התחברות
              </Link>

              <Link
                to="/register"
                className="rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
              >
                הרשמה
              </Link>
            </>
          )}
        </div>
      </div>
      {categoryBar && (
        <div className="bg-white dark:bg-slate-950">
          {categoryBar}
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
          className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100"
        >
          <Navigation categoryBar={categoryBar} />

          <main className="mx-auto max-w-7xl px-4 py-6">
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