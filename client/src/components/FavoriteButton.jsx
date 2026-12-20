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
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${
          isFavorite && isAuthenticated
            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        <span
          aria-hidden="true"
          className={`text-lg leading-none ${
            isFavorite && isAuthenticated ? 'text-rose-600' : 'text-slate-400'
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
        <span role="alert" className="max-w-56 text-xs text-red-600">
          {error}
        </span>
      )}
    </div>
  );
};

export default FavoriteButton;
