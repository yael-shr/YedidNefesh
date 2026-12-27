import { useEffect, useState } from 'react';
import { toggleReaction } from '../../services/reactionService';
import { ensureSocketConnected, socket } from '../../socket/socketClient';
import { useAuth } from '../../hooks/useAuth';

function ThumbIcon({ direction = 'up', filled = false }) {
  const isDown = direction === 'down';

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`h-[18px] w-[18px] shrink-0 transition-transform duration-150 ${
        isDown ? 'rotate-180 translate-y-[0.5px]' : '-translate-y-[0.5px]'
      }`}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 10.5A1.5 1.5 0 0 1 3.5 9h2.2a1.5 1.5 0 0 0 1.37-.9l1.74-3.83A2.25 2.25 0 0 1 10.87 3h.13A2 2 0 0 1 13 5v3.5h6.1a2.25 2.25 0 0 1 2.19 2.75l-1.35 6A2.25 2.25 0 0 1 17.75 19H2v-8.5Z" />
    </svg>
  );
}

function formatCompactCount(count) {
  const num = Number(count) || 0;
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(num);
}

function parseReactionResponse(
  raw,
  clickedType,
  fallbackLiked,
  fallbackDisliked,
  fallbackCount,
  fallbackDislikesCount
) {
  const payload = raw?.data ?? raw ?? {};

  let nextLiked = fallbackLiked;
  let nextDisliked = fallbackDisliked;

  if (typeof payload.liked === 'boolean' || typeof payload.disliked === 'boolean') {
    nextLiked = Boolean(payload.liked);
    nextDisliked = Boolean(payload.disliked);
  } else if (typeof payload.isLiked === 'boolean' || typeof payload.isDisliked === 'boolean') {
    nextLiked = Boolean(payload.isLiked);
    nextDisliked = Boolean(payload.isDisliked);
  } else if ('reactionType' in payload || 'reaction' in payload || 'type' in payload) {
    const activeType = payload.reactionType ?? payload.reaction ?? payload.type ?? null;
    nextLiked = activeType === 'like';
    nextDisliked = activeType === 'dislike';
  } else if (clickedType === 'like') {
    nextLiked = !fallbackLiked;
    if (nextLiked) nextDisliked = false;
  } else if (clickedType === 'dislike') {
    nextDisliked = !fallbackDisliked;
    if (nextDisliked) nextLiked = false;
  }

  const rawCount = payload.likesCount ?? raw?.likesCount;
  const nextCount = typeof rawCount === 'number' ? rawCount : fallbackCount;

  let nextDislikesCount = fallbackDislikesCount;
  if (typeof payload.dislikesCount === 'number') {
    nextDislikesCount = payload.dislikesCount;
  } else if (clickedType === 'dislike') {
    if (!fallbackDisliked && nextDisliked) {
      nextDislikesCount = fallbackDislikesCount + 1;
    } else if (fallbackDisliked && !nextDisliked) {
      nextDislikesCount = Math.max(0, fallbackDislikesCount - 1);
    }
  } else if (clickedType === 'like' && fallbackDisliked && nextLiked) {
    nextDislikesCount = Math.max(0, fallbackDislikesCount - 1);
  }

  return { nextLiked, nextDisliked, nextCount, nextDislikesCount };
}

export default function LikeDislikeButton({
  targetType = 'video',
  targetId,
  videoId = null,
  initialLiked = false,
  initialDisliked = false,
  initialCount = 0,
  initialDislikesCount = 0,
  canViewDislikes = false,
  onToggle,
}) {
  const { isAuthenticated, openAuthModal } = useAuth();

  const [reactionOverride, setReactionOverride] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const overrideIsForTarget =
    reactionOverride?.targetId &&
    reactionOverride.targetType === targetType &&
    String(reactionOverride.targetId) === String(targetId);
  const liked = overrideIsForTarget
    ? reactionOverride.liked
    : Boolean(initialLiked);
  const disliked = overrideIsForTarget
    ? reactionOverride.disliked
    : Boolean(initialDisliked);
  const likesCount = overrideIsForTarget
    ? reactionOverride.likesCount
    : Number(initialCount) || 0;
  const dislikesCount = overrideIsForTarget
    ? reactionOverride.dislikesCount
    : Number(initialDislikesCount) || 0;

  useEffect(() => {
    if (!targetId) return;

    const resolvedRoomVideoId = videoId || (targetType === 'video' ? targetId : null);
    ensureSocketConnected();

    const joinRoom = () => {
      if (resolvedRoomVideoId) {
        socket.emit('join:video', String(resolvedRoomVideoId));
      }
    };

    if (socket.connected) {
      joinRoom();
    }
    socket.on('connect', joinRoom);

    const handleReactionUpdated = (payload) => {
      if (
        payload?.targetType === targetType &&
        String(payload?.targetId) === String(targetId) &&
        typeof payload?.likesCount === 'number'
      ) {
        setReactionOverride((current) => ({
          targetType,
          targetId,
          liked: overrideIsForTarget
            ? current.liked
            : Boolean(initialLiked),
          disliked: overrideIsForTarget
            ? current.disliked
            : Boolean(initialDisliked),
          likesCount: payload.likesCount,
          dislikesCount: overrideIsForTarget
            ? current.dislikesCount
            : Number(initialDislikesCount) || 0,
        }));
      }
    };

    socket.on('reaction:updated', handleReactionUpdated);

    return () => {
      socket.off('connect', joinRoom);
      socket.off('reaction:updated', handleReactionUpdated);
    };
  }, [
    targetType,
    targetId,
    videoId,
    initialLiked,
    initialDisliked,
    initialDislikesCount,
    overrideIsForTarget,
  ]);

  const handleReaction = async (type) => {
    // אם המשתמש לא מחובר - מקפיצים את חלונית ההתחברות מיד
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }

    if (!targetId || loading) return;

    setLoading(true);
    setErrorMsg('');

    const payloadVideoId = videoId || (targetType === 'video' ? targetId : undefined);

    try {
      const data = await toggleReaction({
        targetType,
        targetId,
        type,
        ...(payloadVideoId ? { videoId: payloadVideoId } : {}),
      });
      const { nextLiked, nextDisliked, nextCount, nextDislikesCount } = parseReactionResponse(
        data,
        type,
        liked,
        disliked,
        likesCount,
        dislikesCount
      );

      setReactionOverride({
        targetType,
        targetId,
        liked: nextLiked,
        disliked: nextDisliked,
        likesCount: nextCount,
        dislikesCount: nextDislikesCount,
      });
      onToggle?.({
        liked: nextLiked,
        disliked: nextDisliked,
        likesCount: nextCount,
        dislikesCount: nextDislikesCount,
        raw: data,
      });
    } catch (err) {
      if (err.response?.status === 401) {
        openAuthModal();
      } else {
        setErrorMsg(err.response?.data?.error?.message || 'שגיאה בעדכון התגובה');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <div
        dir="ltr"
        className="inline-flex h-9 items-center overflow-hidden rounded-full border border-stone-200/80 bg-white text-[#0F172A] shadow-xs select-none transition-colors dark:border-slate-700/80 dark:bg-[#161F33] dark:text-slate-100"
      >
        <button
          type="button"
          onClick={() => handleReaction('like')}
          disabled={loading}
          aria-pressed={liked}
          aria-label="לייק"
          className={`inline-flex h-full items-center gap-2 px-3.5 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            liked
              ? 'bg-[#D81B45]/10 text-[#D81B45] dark:bg-[#D81B45]/20 dark:text-rose-300'
              : 'hover:bg-stone-100 dark:hover:bg-[#1D2840]'
          }`}
        >
          <ThumbIcon direction="up" filled={liked} />
          <span className="tabular-nums font-medium">
            {formatCompactCount(likesCount)}
          </span>
        </button>

        <span
          className="h-5 w-[1px] bg-stone-200 dark:bg-slate-700/80"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={() => handleReaction('dislike')}
          disabled={loading}
          aria-pressed={disliked}
          aria-label="דיסלייק"
          className={`inline-flex h-full items-center justify-center gap-1.5 px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            disliked
              ? 'bg-stone-200 text-[#0F172A] dark:bg-slate-700 dark:text-white'
              : 'hover:bg-stone-100 dark:hover:bg-[#1D2840]'
          }`}
        >
          <ThumbIcon direction="down" filled={disliked} />
          {canViewDislikes && (
            <span className="tabular-nums font-medium">
              {formatCompactCount(dislikesCount)}
            </span>
          )}
        </button>
      </div>

      {errorMsg && (
        <span dir="rtl" className="text-xs font-medium text-red-600 dark:text-red-400">
          {errorMsg}
        </span>
      )}
    </div>
  );
}