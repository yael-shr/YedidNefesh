import { useEffect, useState } from 'react';
import { toggleSubscription } from '../services/subscriptionService';

function BellIcon({ filled = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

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
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        isSubscribed
          ? 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
          : 'border-slate-200 bg-white text-slate-900 shadow-xs hover:bg-slate-100'
      }`}
    >
      <BellIcon filled={isSubscribed} />
      <span>{isSubscribed ? 'עוקב' : 'עקוב'}</span>
    </button>
  );
}