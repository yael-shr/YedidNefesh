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
        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium shadow-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D81B45] focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-[#0B1120] dark:disabled:opacity-70 ${
          isFavorite && isAuthenticated
            ? 'border-[#D81B45]/30 bg-rose-50 text-[#D81B45] hover:bg-rose-100 dark:border-[#D81B45]/40 dark:bg-[#D81B45]/15 dark:text-rose-300 dark:hover:bg-[#D81B45]/25 dark:disabled:border-[#D81B45]/25 dark:disabled:bg-[#D81B45]/10'
            : 'border-stone-200/80 bg-white text-[#475569] hover:border-[#D81B45]/30 hover:bg-stone-50 hover:text-[#0F172A] dark:border-slate-700/80 dark:bg-[#161F33] dark:text-[#94A3B8] dark:hover:border-[#D81B45]/40 dark:hover:bg-[#1D2840] dark:hover:text-white dark:disabled:border-slate-800 dark:disabled:bg-[#141C2F]'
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
