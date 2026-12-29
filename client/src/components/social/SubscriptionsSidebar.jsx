import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getMySubscriptions } from '../../services/subscriptionService';

export default function SubscriptionsSidebar() {
  const { isAuthenticated } = useAuth();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;

    const loadSubscriptions = async () => {
      try {
        const list = await getMySubscriptions();
        if (active) setChannels(Array.isArray(list) ? list : []);
      } catch {
        if (active) setChannels([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSubscriptions();
    window.addEventListener('subscriptions:changed', loadSubscriptions);
    return () => {
      active = false;
      window.removeEventListener('subscriptions:changed', loadSubscriptions);
    };
  }, [isAuthenticated]);

  return (
    <aside className="hidden lg:block">
      <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto border-l border-stone-200/80 px-3 py-4 dark:border-slate-800/60">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
            במעקב
          </h2>
          <Link
            to="/profile"
            className="text-[11px] font-semibold text-[#D81B45] hover:underline"
          >
            {t('nav.showAll')}
          </Link>
        </div>

        {loading ? (
          <p className="px-2 py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
            טוען ערוצים...
          </p>
        ) : channels.length === 0 ? (
          <p className="px-2 py-3 text-xs leading-5 text-[#64748B] dark:text-[#94A3B8]">
            עקוב אחר ערוצים כדי לראות אותם כאן.
          </p>
        ) : (
          <nav aria-label="ערוצים במעקב" className="space-y-1">
            {channels.map((channel) => (
              <Link
                key={channel._id}
                to={`/channel/${channel._id}`}
                className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-sm transition hover:bg-stone-100 dark:hover:bg-[#161F33]"
              >
                {channel.avatarUrl ? (
                  <img
                    src={channel.avatarUrl}
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D81B45] text-xs font-bold text-white">
                    {channel.name?.[0]?.toUpperCase() || 'ער'}
                  </div>
                )}
                <span className="min-w-0 flex-1 truncate font-medium text-[#0F172A] dark:text-slate-100">
                  {channel.name}
                </span>
              </Link>
            ))}
          </nav>
        )}
      </div>
    </aside>
  );
}
