import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { toggleSubscription } from '../../services/subscriptionService';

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
  const { t } = useTranslation();
  const { isAuthenticated, openAuthModal } = useAuth();
  const [subscriptionOverride, setSubscriptionOverride] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const overrideIsForChannel =
    subscriptionOverride?.channelId &&
    String(subscriptionOverride.channelId) === String(channelId);
  const isSubscribed = overrideIsForChannel
    ? subscriptionOverride.isSubscribed
    : Boolean(initialIsSubscribed);
  const followersCount = overrideIsForChannel
    ? subscriptionOverride.followersCount
    : Number(initialFollowersCount) || 0;

  if (isOwner) {
    return null;
  }

  async function handleToggle() {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    if (!channelId || isLoading) return;

    setIsLoading(true);
    setError('');
    try {
      const data = await toggleSubscription(channelId);
      const nextSubscribed = Boolean(data?.isSubscribed);
      const nextCount = Number(
        data?.followersCount ?? data?.subscribersCount ?? followersCount
      );

      setSubscriptionOverride({
        channelId,
        isSubscribed: nextSubscribed,
        followersCount: nextCount,
      });
      onToggle?.({
        isSubscribed: nextSubscribed,
        followersCount: nextCount,
      });
    } catch (err) {
      setError(
        err?.response?.data?.error?.message || 'לא ניתן לעדכן את המעקב כרגע'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleToggle}
        disabled={isLoading || !channelId}
        aria-pressed={isSubscribed}
        className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          isSubscribed
            ? 'border border-stone-300 bg-white text-[#0F172A] shadow-xs hover:bg-stone-100 dark:border-slate-700 dark:bg-[#161F33] dark:text-white dark:hover:bg-[#1D2840]'
            : 'bg-[#D81B45] text-white shadow-sm shadow-[#D81B45]/25 hover:bg-[#B01235]'
        }`}
      >
        <BellIcon filled={isSubscribed} />
        <span>{isSubscribed ? t('channel.following') : t('channel.follow')}</span>
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}