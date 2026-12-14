import { useEffect, useState } from 'react';
import { toggleLike } from '../services/likeService';

export default function LikeButton({
  targetType = 'video',
  targetId,
  initialLiked = false,
  initialCount = 0,
  onToggle,
}) {
  const [liked, setLiked] = useState(Boolean(initialLiked));
  const [likesCount, setLikesCount] = useState(Number(initialCount) || 0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setLiked(Boolean(initialLiked));
  }, [initialLiked, targetId]);

  useEffect(() => {
    setLikesCount(Number(initialCount) || 0);
  }, [initialCount, targetId]);

  const handleToggle = async () => {
    if (!targetId || loading) return;

    setLoading(true);
    setErrorMsg('');

    try {
      const data = await toggleLike({ targetType, targetId });
      const nextLiked = Boolean(data?.liked);
      const nextCount =
        typeof data?.likesCount === 'number'
          ? data.likesCount
          : nextLiked
            ? likesCount + 1
            : Math.max(0, likesCount - 1);

      setLiked(nextLiked);
      setLikesCount(nextCount);
      onToggle?.({ liked: nextLiked, likesCount: nextCount, raw: data });
    } catch (err) {
      if (err.response?.status === 401) {
        setErrorMsg('יש להתחבר כדי לסמן לייק');
      } else {
        setErrorMsg(err.response?.data?.error?.message || 'שגיאה בעדכון לייק');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={loading}
        aria-pressed={liked}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition disabled:opacity-60 ${
          liked
            ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        <span aria-hidden="true">{liked ? '♥' : '♡'}</span>
        <span>{liked ? 'אהבתי' : 'לייק'}</span>
        <span className="font-semibold">{likesCount}</span>
      </button>
      {errorMsg && <span className="text-xs text-rose-600">{errorMsg}</span>}
    </div>
  );
}