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
      className={`rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
        isSubscribed
          ? 'bg-slate-200 text-slate-900 hover:bg-slate-300'
          : 'bg-sky-600 text-white hover:bg-sky-700'
      }`}
    >
      {isSubscribed ? 'עוקב' : 'עקוב'} · {followersCount}
    </button>
  );
}