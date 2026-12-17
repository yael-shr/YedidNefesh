import { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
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

// עמודי אימות ופרופיל
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';

// סרגל ניווט עליון דינמי בסגנון רשת חברתית
const Navigation = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const canPublish =
    (user?.hasChannel && user?.channelId) ||
    user?.role === 'admin' ||
    user?.roles?.includes('admin');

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
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-sm transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        {/* צד ימין: לוגו + קישור לבית */}
        <div className="flex shrink-0 items-center gap-5">
          <Logo />
          <Link
            to="/"
            className="hidden text-sm font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white sm:inline-block"
          >
            דף הבית
          </Link>
        </div>

        {/* אמצע: שורת חיפוש מעוגלת */}
        <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:flex">
          <div className="flex w-full items-center overflow-hidden rounded-full border border-slate-300 bg-slate-50 transition focus-within:border-sky-600 focus-within:ring-2 focus-within:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800">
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
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
                />
              </svg>
            </button>
          </div>
        </form>

        {/* צד שמאל: פעולות, התראות, מצב כהה/בהיר ומשתמש */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle />

{isAuthenticated ? (
            <>
              <NotificationBell />

              <Link
                to="/history"
                className="hidden rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:inline-block"
              >
                היסטוריית צפייה
              </Link>

              {user?.hasChannel && user?.channelId && ( 
                <Link
                  to={`/channel/${user.channelId}`}
                  className="hidden rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:inline-block"
                >
                  הערוץ שלי
                </Link>
              )}

              {canPublish && (
                <Link
                  to="/publish"
                  className="rounded-full bg-amber-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700"
                >
                  + פרסום סרטון
                </Link>
              )}

              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white dark:bg-sky-600">
                  {user?.displayName?.[0]?.toUpperCase() || 'U'}
                </span>
                <span className="hidden sm:inline">{user?.displayName || 'פרופיל'}</span>
              </Link>

              <button
                type="button"
                onClick={logout}
                className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-900/50"
              >
                התנתק
              </button>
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
    </header>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div
          dir="rtl"
          className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100"
        >
          <Navigation />
          <main className="mx-auto max-w-7xl px-4 py-6">
            <Routes>
              {/* נתיבים ציבוריים */}
              <Route path="/" element={<HomePage />} />
              <Route path="/channel/:id" element={<ChannelPage />} />
              <Route path="/watch/:videoId" element={<WatchPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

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
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;