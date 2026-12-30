import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const { i18n } = useTranslation();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    try {
      setLoading(true);
      setError('');
      setMessage('');
      const res = await api.post('/auth/forgot-password', { email: trimmed });
      setMessage(
        res.data?.data?.message ||
          i18n.language === 'en'
            ? 'If the email exists, a password reset link will be sent.'
            : 'אם האימייל קיים במערכת, נשלח אליו קישור לאיפוס סיסמה'
      );
      setEmail('');
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          i18n.language === 'en'
            ? 'Could not send the request. Please try again.'
            : 'אירעה שגיאה בשליחת הבקשה, נסי שוב'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="mx-auto mt-12 max-w-md rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33] sm:p-8"
    >
      <h1 className="text-xl font-bold text-[#0F172A] dark:text-white">
        {i18n.language === 'en' ? 'Forgot password' : 'שכחתי סיסמה'}
      </h1>
      <p className="mt-1.5 text-sm text-[#475569] dark:text-[#94A3B8]">
        {i18n.language === 'en'
          ? 'Enter the email you registered with and we will send you a reset link.'
          : 'הזיני את כתובת האימייל שאיתה נרשמת ונשלח אלייך קישור לאיפוס הסיסמה.'}
      </p>

      {message && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          {message}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="forgot-email"
            className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]"
          >
            {i18n.language === 'en' ? 'Email' : 'אימייל'}
          </label>
          <input
            id="forgot-email"
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !email.trim()}
          className="w-full rounded-full bg-[#D81B45] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-50"
        >
          {loading
            ? (i18n.language === 'en' ? 'Sending...' : 'שולח...')
            : (i18n.language === 'en' ? 'Send reset link' : 'שלחי קישור לאיפוס')}
        </button>
      </form>

      <div className="mt-4 text-center">
        <Link
          to="/login"
          className="text-sm font-medium text-[#D81B45] hover:underline dark:text-rose-400"
        >
          {i18n.language === 'en' ? 'Back to login' : 'חזרה להתחברות'}
        </Link>
      </div>
    </div>
  );
}
