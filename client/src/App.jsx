import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/Guards/ProtectedRoute';
import { RoleGuard } from './components/Guards/RoleGuard';
import NotificationBell from './components/NotificationBell';

// עמודים קיימים
import HomePage from './pages/HomePage';
import ChannelPage from './pages/ChannelPage';
import PublishVideoPage from './pages/PublishVideoPage';
import WatchPage from './pages/WatchPage';
import NotificationsPage from './pages/NotificationsPage';
import HistoryPage from './pages/HistoryPage';
import FavoritesPage from './pages/FavoritesPage';

// עמודי אימות ופרופיל
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';

// סרגל ניווט עליון דינמי
const Navigation = () => {
  const { user, logout, isAuthenticated } = useAuth();

  return (
    <nav className="bg-slate-900 text-white p-4 flex justify-between items-center dir-rtl">
      <div className="flex items-center space-x-6 space-x-reverse">
        <Link to="/" className="text-xl font-bold text-red-500">
          YedidNefesh
        </Link>
        <Link to="/" className="hover:text-red-400">
          דף הבית
        </Link>
      </div>

      <div className="flex items-center space-x-4 space-x-reverse">
        {isAuthenticated ? (
          <>
            <span className="text-gray-300 text-sm">שלום, {user?.displayName}</span>
            <NotificationBell />
            <Link to="/history" className="hover:text-red-400">
              היסטוריית צפייה
            </Link>
            <Link to="/favorites" className="hover:text-red-400">
              מועדפים
            </Link>
            {user?.hasChannel && user?.channelId && (
              <>
                <Link
                  to={`/channel/${user.channelId}`}
                  className="hover:text-amber-400 text-sm font-medium"
                >
                  הערוץ שלי
                </Link>
                <Link
                  to="/publish"
                  className="bg-amber-600 px-3 py-1 rounded text-sm font-medium hover:bg-amber-700 transition"
                >
                  פרסום סרטון +
                </Link>
              </>
            )}
            <Link to="/profile" className="hover:text-red-400">
              פרופיל
            </Link>
            <button
              onClick={logout}
              className="bg-red-600 px-3 py-1 rounded text-sm hover:bg-red-700 transition"
            >
              התנתק
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:text-red-400">
              התחברות
            </Link>
            <Link
              to="/register"
              className="bg-red-600 px-3 py-1 rounded text-sm hover:bg-red-700 transition"
            >
              הרשמה
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-gray-100">
          <Navigation />
          <div className="container mx-auto p-4">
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
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;