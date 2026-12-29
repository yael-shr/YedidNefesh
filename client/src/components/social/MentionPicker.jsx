import { useEffect, useState } from 'react';
import { searchMentionUsers } from '../../services/userService';

export default function MentionPicker({
  value,
  onSelect,
  onClose,
  position = 'root',
}) {
  const [query, setQuery] = useState(value || '');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let active = true;
    const loadUsers = async () => {
      setLoading(true);
      try {
        const list = await searchMentionUsers(query);
        if (active) setUsers(Array.isArray(list) ? list : []);
      } catch {
        if (active) setUsers([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = window.setTimeout(loadUsers, 120);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [users]);

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((current) =>
        users.length === 0 ? 0 : (current + 1) % users.length
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((current) =>
        users.length === 0
          ? 0
          : (current - 1 + users.length) % users.length
      );
    } else if (event.key === 'Enter' && users[activeIndex]) {
      event.preventDefault();
      onSelect(users[activeIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className={`absolute z-50 ${
        position === 'reply' ? 'bottom-full mb-2' : 'top-full mt-2'
      } right-0 w-full max-w-[260px] overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl dark:border-slate-700 dark:bg-[#161F33]`}
      onKeyDown={handleKeyDown}
    >
      <div className="border-b border-stone-200 p-2 dark:border-slate-700">
        <input
          autoFocus
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="חיפוש משתמש..."
          className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D81B45] dark:border-slate-700 dark:bg-[#0F1629] dark:text-white"
        />
      </div>

      <div className="max-h-56 overflow-y-auto p-1.5">
        {loading ? (
          <p className="px-3 py-4 text-center text-xs text-slate-500">
            טוען משתמשים...
          </p>
        ) : users.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs text-slate-500">
            לא נמצאו משתמשים
          </p>
        ) : (
          users.map((user, index) => (
            <button
              key={user._id}
              type="button"
              onClick={() => onSelect(user)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-right transition ${
                index === activeIndex
                  ? 'bg-stone-100 dark:bg-[#1D2840]'
                  : 'hover:bg-stone-100 dark:hover:bg-[#1D2840]'
              }`}
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D81B45] text-xs font-bold text-white">
                  {(user.displayName || user.username || 'U')[0].toUpperCase()}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-[#0F172A] dark:text-white">
                  {user.displayName || user.username}
                </span>
                <span className="block text-xs text-slate-500" dir="ltr">
                  @{user.username}
                </span>
              </span>
            </button>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full border-t border-stone-200 px-3 py-2 text-xs font-medium text-slate-500 hover:bg-stone-50 dark:border-slate-700 dark:hover:bg-[#1D2840]"
      >
        סגור
      </button>
    </div>
  );
}
