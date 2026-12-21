import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';

export const AuthModal = () => {
  // שליפה ישירה מה-AuthContext - ללא תלות ב-props חיצוניים!
  const { isAuthModalOpen, closeAuthModal, login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // אם המודאל אינו פתוח - לא מרנדרים דבר
  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(email, password);
      closeAuthModal(); // סגירת המודאל בעת התחברות מוצלחת
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'שגיאה בהתחברות למערכת');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 dark:bg-slate-900 shadow-2xl dir-rtl">
        {/* כפתור סגירה X */}
        <button
          onClick={closeAuthModal}
          type="button"
          className="absolute top-4 left-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 transition"
          aria-label="סגירה"
        >
          ✕
        </button>

        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            התחברות לחשבון
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            התחברי כדי לסמן לייק ולהשתתף בקהילה
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              דוא"ל
            </label>
            <input
              type="email"
              required
              dir="ltr"
              placeholder="name@example.com"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              סיסמה
            </label>
            <input
              type="password"
              required
              dir="ltr"
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-60"
          >
            {submitting ? 'מתחבר...' : 'התחברות'}
          </button>
        </form>
      </div>
    </div>
  );
};