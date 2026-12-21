import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from '../components/common/Logo';

export const LoginPage = ({ isModal = false, onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(email, password);
      if (isModal) {
        onSuccess?.();
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בהתחברות למערכת');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`mx-auto flex w-full items-center justify-center ${isModal ? 'py-4' : 'min-h-[70vh] max-w-md py-8'}`}>
      <div className={`w-full rounded-2xl bg-white p-6 transition-colors dark:bg-slate-900 ${isModal ? '' : 'border border-slate-200 shadow-sm dark:border-slate-800 sm:p-8'}`}>
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Logo />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              התחברות לחשבון
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isModal ? 'התחברי כדי לסמן לייק ולהשתתף בקהילה' : 'שמחים לראות אותך שוב ב-YedidNefesh'}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              דוא"ל
            </label>
            <input
              id="login-email"
              type="email"
              required
              dir="ltr"
              autoComplete="email"
              placeholder="name@example.com"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              סיסמה
            </label>
            <input
              id="login-password"
              type="password"
              required
              dir="ltr"
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        <div className="text-left">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
          >
            שכחתי סיסמה?
          </Link>
        </div>
          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'מתחבר...' : 'התחברות'}
          </button>
        </form>
         

        <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
          עדיין אין לך חשבון?{' '}
          <Link
            to="/register"
            className="font-semibold text-red-600 transition hover:underline dark:text-red-400"
          >
            הרשמה כאן
          </Link>
        </p>
      </div>
    </div>
  );
};