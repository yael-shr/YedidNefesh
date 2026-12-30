import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from './CampaignReviewPanel.jsx';
import { AdminIcon } from './AdminIcon.jsx';

export function ChannelManagementPanel({
  channels,
  searchQuery,
  onSearchChange,
  onToggleBlock,
  pagination,
  onLoadMore,
}) {
  const { i18n } = useTranslation();
  const [expandedChannelId, setExpandedChannelId] = useState(null);
  const loadMoreRef = useRef(null);
  const query = searchQuery.toLowerCase().trim();
  const filteredChannels = channels.filter((channel) => {
    if (!query) return true;
    return [channel.name, channel.description].some((value) =>
      String(value || '').toLowerCase().includes(query)
    );
  });

  useEffect(() => {
    if (
      !loadMoreRef.current ||
      pagination?.page >= pagination?.totalPages
    ) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onLoadMore();
      },
      { rootMargin: '200px' }
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [onLoadMore, pagination?.page, pagination?.totalPages]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-full bg-[#D81B45] ring-4 ring-[#D81B45]/20" />
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              {i18n.language === 'en'
                ? 'Channel management'
                : 'רשימת ערוצי התוכן במערכת'}
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {i18n.language === 'en' ? 'Total channels' : 'סה״כ ערוצים'}: {pagination?.total ?? channels.length}
          </p>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={i18n.language === 'en'
            ? 'Search by channel name or description...'
            : 'חיפוש לפי שם ערוץ או תיאור...'}
          className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs text-[#0F172A] placeholder-[#64748B] shadow-xs transition focus:border-[#D81B45] focus:outline-none focus:ring-2 focus:ring-[#D81B45]/20 sm:w-80 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:placeholder-[#94A3B8]"
        />
      </div>

      {filteredChannels.length === 0 ? (
        <EmptyState
          icon="channels"
          title={query
            ? (i18n.language === 'en' ? 'No channels match your search.' : 'לא נמצאו ערוצים התואמים את החיפוש.')
            : (i18n.language === 'en' ? 'No active channels.' : 'אין ערוצים פעילים במערכת.')}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {filteredChannels.map((channel) => (
            <article
              key={channel._id}
              onClick={() => setExpandedChannelId((current) =>
                current === channel._id ? null : channel._id
              )}
              className={`cursor-pointer rounded-xl border px-3 py-2.5 shadow-sm transition hover:shadow-md ${
                channel.isBlocked
                  ? 'border-rose-200 bg-rose-50/50 dark:border-rose-900/60 dark:bg-rose-950/30'
                  : 'border-slate-200 bg-white dark:border-slate-800/60 dark:bg-[#161F33]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-[#0F172A] dark:text-white">{channel.name}</h3>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`transition-transform ${
                      expandedChannelId === channel._id ? '-rotate-180' : ''
                    }`}
                  >
                    <AdminIcon name="chevron" className="h-4 w-4" />
                  </span>
                </div>
              </div>
              {expandedChannelId === channel._id && (
                <div className="mt-4 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-[#0F1629] dark:text-slate-300">
                  <p><strong>{i18n.language === 'en' ? 'Full description' : 'תיאור מלא'}:</strong> {channel.description || (i18n.language === 'en' ? 'No description' : 'אין תיאור')}</p>
                  <p><strong>{i18n.language === 'en' ? 'Subscribers' : 'עוקבים'}:</strong> {Number(channel.followersCount || 0).toLocaleString(i18n.language === 'en' ? 'en-US' : 'he-IL')}</p>
                  <p><strong>{i18n.language === 'en' ? 'Views' : 'צפיות'}:</strong> {Number(channel.totalViews || 0).toLocaleString(i18n.language === 'en' ? 'en-US' : 'he-IL')}</p>
                  <p><strong>{i18n.language === 'en' ? 'Status' : 'סטטוס'}:</strong> {channel.isBlocked ? (i18n.language === 'en' ? 'Blocked' : 'חסום') : (i18n.language === 'en' ? 'Active' : 'פעיל')}</p>
                  {channel.blockedReason && (
                    <p><strong>{i18n.language === 'en' ? 'Block reason' : 'סיבת חסימה'}:</strong> {channel.blockedReason}</p>
                  )}
                  {channel.createdAt && (
                    <p><strong>{i18n.language === 'en' ? 'Created' : 'נוצר'}:</strong> {new Date(channel.createdAt).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'he-IL')}</p>
                  )}
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleBlock(channel._id, channel.isBlocked);
                    }}
                    className={`mt-1 w-full rounded-full px-3 py-2 text-xs font-bold text-white ${
                      channel.isBlocked ? 'bg-emerald-600' : 'bg-[#D81B45]'
                    }`}
                  >
                    {i18n.language === 'en'
                      ? (channel.isBlocked ? 'Unblock channel' : 'Block channel')
                      : (channel.isBlocked ? 'שחרר חסימה' : 'חסום ערוץ')}
                  </button>
                </div>
              )}
            </article>
            ))}
          </div>
          {pagination?.page < pagination?.totalPages && (
            <div ref={loadMoreRef} className="flex justify-center py-4">
              <span className="text-xs text-slate-400">
                {i18n.language === 'en' ? 'Loading more channels...' : 'טוען עוד ערוצים...'}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
