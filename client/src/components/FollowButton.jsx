import { useEffect, useState } from 'react';
import { toggleSubscription } from '../services/subscriptionService';

export default function FollowButton({
  channelId,
  initialIsSubscribed = false,
  initialFollowersCount = 0,
  isOwner = false,
  onToggle,
}) {
  const [isSubscribed, setIsSubscribed] = useState(Boolean(initialIsSubscribed));
  const [followersCount, setFollowersCount] = useState(
    Number(initialFollowersCount) || 0
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setIsSubscribed(Boolean(initialIsSubscribed));
  }, [initialIsSubscribed]);

  useEffect(() => {
    setFollowersCount(Number(initialFollowersCount) || 0);
  }, [initialFollowersCount]);

  if (isOwner) {
    return null;
  }

  async function handleToggle() {
    if (!channelId || isLoading) return;

    setIsLoading(true);
    try {
      const data = await toggleSubscription(channelId);
      const nextSubscribed = Boolean(data?.isSubscribed);
      const nextCount = Number(
        data?.followersCount ?? data?.subscribersCount ?? followersCount
      );

      setIsSubscribed(nextSubscribed);
      setFollowersCount(nextCount);
      onToggle?.({
        isSubscribed: nextSubscribed,
        followersCount: nextCount,
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isLoading || !channelId}
      aria-pressed={isSubscribed}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        isSubscribed
          ? 'border border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
          : 'bg-sky-600 text-white shadow-sm hover:bg-sky-700 dark:bg-sky-600 dark:hover:bg-sky-500'
      }`}
    >
      <span>{isSubscribed ? '✓ עוקב' : 'עקוב'}</span>
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
          isSubscribed
            ? 'bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300'
            : 'bg-white/20 text-white'
        }`}
      >
        {followersCount.toLocaleString('he-IL')}
      </span>
    </button>
  );
}