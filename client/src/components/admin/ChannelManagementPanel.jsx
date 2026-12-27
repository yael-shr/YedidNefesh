import { EmptyState } from './CampaignReviewPanel.jsx';

export function ChannelManagementPanel({ channels, searchQuery, onSearchChange, onToggleBlock }) {
  const query = searchQuery.toLowerCase().trim();
  const filteredChannels = channels.filter((channel) => {
    if (!query) return true;
    return [channel.name, channel.description].some((value) =>
      String(value || '').toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">רשימת ערוצי התוכן במערכת</h2>
          <p className="text-xs text-slate-500">סה״כ ערוצים: {channels.length}</p>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="חיפוש לפי שם ערוץ או תיאור..."
          className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs text-[#0F172A] placeholder-[#64748B] sm:w-80 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:placeholder-[#94A3B8]"
        />
      </div>

      {filteredChannels.length === 0 ? (
        <EmptyState icon="📺" title={query ? 'לא נמצאו ערוצים התואמים את החיפוש.' : 'אין ערוצים פעילים במערכת.'} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredChannels.map((channel) => (
            <article
              key={channel._id}
              className={`rounded-2xl border p-5 ${
                channel.isBlocked
                  ? 'border-rose-200 bg-rose-50/50 dark:border-rose-900/60 dark:bg-rose-950/30'
                  : 'border-slate-200 bg-white dark:border-slate-800/60 dark:bg-[#161F33]'
              }`}
            >
              <div className="flex justify-between">
                <h3 className="font-bold text-[#0F172A] dark:text-white">{channel.name}</h3>
                <span className="text-xs">{channel.isBlocked ? '🔴 חסום' : '🟢 פעיל'}</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                עוקבים: {Number(channel.followersCount || 0).toLocaleString()} | צפיות: {Number(channel.totalViews || 0).toLocaleString()}
              </p>
              {channel.description && (
                <p className="mt-2 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{channel.description}</p>
              )}
              <button
                type="button"
                onClick={() => onToggleBlock(channel._id, channel.isBlocked)}
                className={`mt-4 w-full rounded-full py-2 text-xs font-bold text-white ${
                  channel.isBlocked ? 'bg-emerald-600' : 'bg-[#D81B45]'
                }`}
              >
                {channel.isBlocked ? 'שחרר חסימת ערוץ' : '🚫 חסום ערוץ תוכן'}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
