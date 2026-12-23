import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getFavoriteErrorMessage,
  toggleFavorite,
} from '../services/favoriteService';

const FavoriteButton = ({
  videoId,
  isFavorite = false,
  disabled = false,
  className = '',
  onError,
  onToggle,
}) => {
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
              ? 'הסרה מהמועדפים'
              : 'הוספה למועדפים'
            : 'התחברות כדי לשמור למועדפים'
        }
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-slate-900 dark:disabled:opacity-70 ${
          isFavorite && isAuthenticated
            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-900/70 dark:disabled:border-rose-900 dark:disabled:bg-rose-950/40 dark:disabled:text-rose-300'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 dark:disabled:border-slate-700 dark:disabled:bg-slate-800/70 dark:disabled:text-slate-400'
        }`}
      >
        <span
          aria-hidden="true"
          className={`text-lg leading-none ${
            isFavorite && isAuthenticated
              ? 'text-rose-600 dark:text-rose-300'
              : 'text-slate-400 dark:text-slate-400'
          }`}
        >
          {isFavorite && isAuthenticated ? '♥' : '♡'}
        </span>
        <span>
          {saving
            ? 'מעדכן...'
            : !isAuthenticated
              ? 'התחברות לשמירה'
              : isFavorite
                ? 'נשמר'
                : 'שמירה'}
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
