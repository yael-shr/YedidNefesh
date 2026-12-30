import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';

export default function ResetPasswordPage() {
  const { i18n } = useTranslation();
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      setError(i18n.language === 'en'
        ? 'Password must contain at least 6 characters'
        : 'הסיסמה חייבת להכיל לפחות 6 תווים');
      return;
    }
    if (password !== confirmPassword) {
      setError(i18n.language === 'en'
        ? 'Passwords do not match'
        : 'הסיסמאות אינן תואמות');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('');
      const res = await api.post(`/auth/reset-password/${token}`, { password });
      setMessage(
        res.data?.data?.message ||
          (i18n.language === 'en'
            ? 'Password updated successfully!'
            : 'הסיסמה עודכנה בהצלחה!')
      );
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          i18n.language === 'en'
            ? 'Reset link is invalid or has expired'
            : 'קישור האיפוס לא תקין או שפג תוקפו'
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
        {i18n.language === 'en' ? 'Choose a new password' : 'בחירת סיסמה חדשה'}
      </h1>
      <p className="mt-1.5 text-sm text-[#475569] dark:text-[#94A3B8]">
        {i18n.language === 'en'
          ? 'Enter a new password for your account.'
          : 'הזיני סיסמה חדשה לחשבון שלך.'}
      </p>

      {message && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          {message} — {i18n.language === 'en'
            ? 'Redirecting to login...'
            : 'מעביר אותך להתחברות...'}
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
            htmlFor="new-password"
            className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]"
          >
            {i18n.language === 'en' ? 'New password' : 'סיסמה חדשה'}
          </label>
          <input
            id="new-password"
            type="password"
            required
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={i18n.language === 'en' ? 'At least 6 characters' : 'לפחות 6 תווים'}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
          />
        </div>

        <div>
          <label
            htmlFor="confirm-password"
            className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]"
          >
            {i18n.language === 'en' ? 'Confirm new password' : 'אימות סיסמה חדשה'}
          </label>
          <input
            id="confirm-password"
            type="password"
            required
            dir="ltr"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={i18n.language === 'en'
              ? 'Enter the password again'
              : 'הזיני שוב את הסיסמה'}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#D81B45] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-50"
        >
          {loading
            ? (i18n.language === 'en' ? 'Updating...' : 'מעדכן...')
            : (i18n.language === 'en' ? 'Update password' : 'עדכן סיסמה')}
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
