import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Logo from '../components/common/Logo';

export const LoginPage = ({ isModal = false, onSuccess }) => {
  const { t } = useTranslation();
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
    <div className={`mx-auto flex w-full items-center justify-center ${isModal ? 'py-4' : 'min-h-[70vh] max-w-lg py-8'}`}>
      <div className={`w-full rounded-2xl bg-white p-6 transition-colors dark:bg-[#161F33] ${isModal ? '' : 'border border-stone-200/80 shadow-sm dark:border-slate-800/60 sm:p-8'}`}>
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Logo />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              {t('auth.loginTitle')}
            </h1>
            <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
              {isModal ? t('auth.modalLoginSubtitle') : t('auth.loginSubtitle')}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]"
            >
              {t('auth.email')}
            </label>
            <input
              id="login-email"
              type="email"
              required
              dir="ltr"
              autoComplete="email"
              placeholder="name@example.com"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]"
            >
              {t('auth.password')}
            </label>
            <input
              id="login-password"
              type="password"
              required
              dir="ltr"
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        <div className="text-left">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-[#D81B45] hover:underline dark:text-rose-400"
          >
            {t('auth.forgotPassword')}
          </Link>
        </div>
          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-full bg-[#D81B45] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t('auth.loggingIn') : t('nav.login')}
          </button>
        </form>
         

        <p className="mt-6 border-t border-stone-200/70 pt-5 text-center text-sm text-[#475569] dark:border-slate-800/60 dark:text-[#94A3B8]">
          {t('auth.noAccount')}{' '}
          <Link
            to="/register"
            className="font-semibold text-[#D81B45] transition hover:underline dark:text-rose-400"
          >
            {t('auth.registerHere')}
          </Link>
        </p>
      </div>
    </div>
  );
};