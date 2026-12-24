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
      <div className="relative w-full max-w-md rounded-2xl border border-stone-200/80 bg-white p-6 shadow-2xl dark:border-slate-800/80 dark:bg-[#161F33] dir-rtl">
        {/* כפתור סגירה X */}
        <button
          onClick={closeAuthModal}
          type="button"
          className="absolute top-4 left-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-[#475569] transition hover:bg-stone-200 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
          aria-label="סגירה"
        >
          ✕
        </button>

        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <h2 className="text-2xl font-bold text-[#0F172A] dark:text-white">
            התחברות לחשבון
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            התחברי כדי לסמן לייק ולהשתתף בקהילה
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              דוא"ל
            </label>
            <input
              type="email"
              required
              dir="ltr"
              placeholder="name@example.com"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              סיסמה
            </label>
            <input
              type="password"
              required
              dir="ltr"
              placeholder="••••••••"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#D81B45] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-60"
          >
            {submitting ? 'מתחבר...' : 'התחברות'}
          </button>
        </form>
      </div>
    </div>
  );
};