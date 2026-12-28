import { EmptyState } from './CampaignReviewPanel.jsx';

export function UserManagementPanel({ users, searchQuery, onSearchChange, onToggleBlock }) {
  const query = searchQuery.toLowerCase().trim();
  const filteredUsers = users.filter((user) => {
    if (!query) return true;
    return [user.displayName, user.username, user.email].some((value) =>
      String(value || '').toLowerCase().includes(query)
    );
  });

  return (
    <PanelLayout
      title="רשימת כל המשתמשים במערכת"
      count={users.length}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      placeholder="חיפוש לפי שם, כינוי או דוא״ל..."
    >
      {filteredUsers.length === 0 ? (
        <EmptyState icon="👥" title={query ? 'לא נמצאו משתמשים התואמים את החיפוש.' : 'אין משתמשים רשומים במערכת.'} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredUsers.map((user) => (
            <article
              key={user._id}
              className={`flex flex-col justify-between rounded-2xl border p-5 ${
                user.isAccountBlocked
                  ? 'border-rose-200 bg-rose-50/50 dark:border-rose-900/60 dark:bg-rose-950/30'
                  : 'border-slate-200 bg-white dark:border-slate-800/60 dark:bg-[#161F33]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D81B45]/10 font-bold text-[#D81B45]">
                    {(user.displayName || user.username || 'U').slice(0, 2).toUpperCase()}
                  </span>
                  <StatusBadge blocked={user.isAccountBlocked} />
                </div>
                <h3 className="mt-3 font-bold text-[#0F172A] dark:text-white">
                  {user.displayName || user.username}
                </h3>
                <p className="text-xs text-slate-500" dir="ltr">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => onToggleBlock(user._id, user.isAccountBlocked)}
                className={`mt-4 rounded-full py-2 text-xs font-bold text-white ${
                  user.isAccountBlocked ? 'bg-emerald-600' : 'bg-[#D81B45]'
                }`}
              >
                {user.isAccountBlocked ? 'שחרר חסימה' : '🚫 חסום משתמש'}
              </button>
            </article>
          ))}
        </div>
      )}
    </PanelLayout>
  );
}

function StatusBadge({ blocked }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
      blocked
        ? 'bg-rose-100 text-[#D81B45] dark:bg-rose-950/50 dark:text-rose-300'
        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
    }`}>
      {blocked ? '🔴 חסום' : '🟢 פעיל'}
    </span>
  );
}

function PanelLayout({ title, count, searchQuery, onSearchChange, placeholder, children }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">{title}</h2>
          <p className="text-xs text-slate-500">סה״כ: {count}</p>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={placeholder}
          className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs text-[#0F172A] placeholder-[#64748B] sm:w-80 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:placeholder-[#94A3B8]"
        />
      </div>
      {children}
    </div>
  );
}
