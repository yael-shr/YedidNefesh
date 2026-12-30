import { useEffect, useRef, useState } from 'react';
import { EmptyState } from './CampaignReviewPanel.jsx';
import { AdminIcon } from './AdminIcon.jsx';
import { useTranslation } from 'react-i18next';

export function UserManagementPanel({
  users,
  searchQuery,
  onSearchChange,
  onToggleBlock,
  pagination,
  onLoadMore,
}) {
  const { i18n } = useTranslation();
  const [expandedUserId, setExpandedUserId] = useState(null);
  const loadMoreRef = useRef(null);
  const query = searchQuery.toLowerCase().trim();
  const filteredUsers = users.filter((user) => {
    if (!query) return true;
    return [user.displayName, user.username, user.email].some((value) =>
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
    <PanelLayout
      title={i18n.language === 'en'
        ? 'All system users'
        : 'רשימת כל המשתמשים במערכת'}
      count={pagination?.total ?? users.length}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      placeholder={i18n.language === 'en'
        ? 'Search by name, username or email...'
        : 'חיפוש לפי שם, כינוי או דוא״ל...'}
    >
      {filteredUsers.length === 0 ? (
        <EmptyState
          icon="users"
          title={query
            ? (i18n.language === 'en' ? 'No users match your search.' : 'לא נמצאו משתמשים התואמים את החיפוש.')
            : (i18n.language === 'en' ? 'No registered users.' : 'אין משתמשים רשומים במערכת.')}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {filteredUsers.map((user) => (
            <article
              key={user._id}
              onClick={() => setExpandedUserId((current) =>
                current === user._id ? null : user._id
              )}
              className={`cursor-pointer rounded-xl border px-3 py-2.5 shadow-sm transition hover:shadow-md ${
                user.isAccountBlocked
                  ? 'border-rose-200 bg-rose-50/50 dark:border-rose-900/60 dark:bg-rose-950/30'
                  : 'border-slate-200 bg-white dark:border-slate-800/60 dark:bg-[#161F33]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D81B45]/10 text-xs font-bold text-[#D81B45]">
                    {(user.displayName || user.username || 'U').slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-[#0F172A] dark:text-white">
                  {user.displayName || user.username}
                    </h3>
                    <p className="truncate text-[11px] text-slate-500" dir="ltr">{user.email}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge blocked={user.isAccountBlocked} />
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleBlock(user._id, user.isAccountBlocked);
                    }}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold text-white ${
                      user.isAccountBlocked ? 'bg-emerald-600' : 'bg-[#D81B45]'
                    }`}
                  >
                    {i18n.language === 'en'
                      ? (user.isAccountBlocked ? 'Unblock' : 'Block')
                      : (user.isAccountBlocked ? 'שחרר' : 'חסום')}
                  </button>
                </div>
              </div>
              {expandedUserId === user._id && (
                <div className="mt-4 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-[#0F1629] dark:text-slate-300">
                  <p><strong>{i18n.language === 'en' ? 'Username' : 'שם משתמש'}:</strong> @{user.username || '-'}</p>
                  <p><strong>{i18n.language === 'en' ? 'Role' : 'תפקיד'}:</strong> {(user.roles || [user.role || 'user']).join(', ')}</p>
                  <p><strong>{i18n.language === 'en' ? 'Status' : 'סטטוס'}:</strong> {user.isAccountBlocked ? (i18n.language === 'en' ? 'Blocked' : 'חסום') : (i18n.language === 'en' ? 'Active' : 'פעיל')}</p>
                  {user.blockReasonDetails && (
                    <p><strong>{i18n.language === 'en' ? 'Block reason' : 'סיבת חסימה'}:</strong> {user.blockReasonDetails}</p>
                  )}
                  {user.createdAt && (
                    <p><strong>{i18n.language === 'en' ? 'Joined' : 'הצטרף'}:</strong> {new Date(user.createdAt).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'he-IL')}</p>
                  )}
                </div>
              )}
            </article>
            ))}
          </div>
          {pagination?.page < pagination?.totalPages && (
            <div ref={loadMoreRef} className="flex justify-center py-4">
              <span className="text-xs text-slate-400">
                {i18n.language === 'en' ? 'Loading more users...' : 'טוען עוד משתמשים...'}
              </span>
            </div>
          )}
        </>
      )}
    </PanelLayout>
  );
}

function StatusBadge({ blocked }) {
  const { i18n } = useTranslation();
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
      blocked
        ? 'bg-rose-100 text-[#D81B45] dark:bg-rose-950/50 dark:text-rose-300'
        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
    }`}>
      <span>
        {i18n.language === 'en'
          ? (blocked ? 'Blocked' : 'Active')
          : (blocked ? 'חסום' : 'פעיל')}
      </span>
        <AdminIcon
          name={blocked ? 'blocked' : 'active'}
          className="h-3.5 w-3.5"
        />
    </span>
  );
}

function PanelLayout({ title, count, searchQuery, onSearchChange, placeholder, children }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-full bg-[#D81B45] ring-4 ring-[#D81B45]/20" />
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">{title}</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">סה״כ: {count}</p>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={placeholder}
          className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs text-[#0F172A] placeholder-[#64748B] shadow-xs transition focus:border-[#D81B45] focus:outline-none focus:ring-2 focus:ring-[#D81B45]/20 sm:w-80 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:placeholder-[#94A3B8]"
        />
      </div>
      {children}
    </div>
  );
}
