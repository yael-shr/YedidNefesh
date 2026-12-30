import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from 'react-i18next';
import {
  getFavoriteErrorMessage,
  toggleFavorite,
} from '../../services/favoriteService';

const FavoriteButton = ({
  videoId,
  isFavorite = false,
  disabled = false,
  className = '',
  onError,
  onToggle,
}) => {
  const { t } = useTranslation();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleToggle = async () => {
    if (!videoId || saving || disabled || authLoading) return;

    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setSaving(true);
    setError('');
    onError?.('');
    try {
      const nextIsFavorite = await toggleFavorite(videoId, isFavorite);
      onToggle?.(nextIsFavorite);
    } catch (err) {
      if (err?.response?.status === 401) {
        navigate('/login', { state: { from: location } });
      } else {
        const message = getFavoriteErrorMessage(
          err,
          'לא ניתן לעדכן את רשימת המועדפים'
        );
        if (onError) {
          onError(message);
        } else {
          setError(message);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={saving || disabled || authLoading}
        aria-pressed={isAuthenticated && isFavorite}
        aria-label={
          isAuthenticated
            ? isFavorite
              ? t('common.remove')
              : t('common.save')
            : t('common.loginRequired')
        }
        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium shadow-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D81B45] focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-[#0B1120] dark:disabled:opacity-70 ${
          isFavorite && isAuthenticated
            ? 'inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold transition hover:bg-slate-100 dark:border-slate-700/80 dark:bg-[#1E293B] dark:hover:bg-[#273549]'
            : 'inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold transition hover:bg-slate-100 dark:border-slate-700/80 dark:bg-[#1E293B] dark:hover:bg-[#273549]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`text-lg leading-none ${
            isFavorite && isAuthenticated
              ? 'text-[#D81B45] dark:text-rose-400'
              : 'text-[#64748B] dark:text-[#94A3B8]'
          }`}
        >
          {isFavorite && isAuthenticated ? '♥' : '♡'}
        </span>
        <span>
          {saving
            ? t('common.saving')
            : !isAuthenticated
              ? t('nav.login')
              : isFavorite
                ? t('common.saved')
                : t('common.save')}
        </span>
      </button>
      {error && (
        <span role="alert" className="max-w-56 text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
};

export default FavoriteButton;
