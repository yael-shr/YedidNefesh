import { useEffect, useRef, useState } from 'react';
import api from '../services/api';

function getActiveMention(text = '', cursorPos = 0) {
  const safePos = Math.max(0, Math.min(cursorPos, text.length));
  const beforeCursor = text.slice(0, safePos);
  const match = beforeCursor.match(/(?:^|\s)@([a-zA-Z0-9_.-]*)$/);
  if (!match) return null;

  return {
    query: match[1] || '',
    startIndex: beforeCursor.lastIndexOf('@'),
    endIndex: safePos,
  };
}

export default function MentionTextarea({
  value,
  onChange,
  currentUserId,
  enabled = true,
  rows = 2,
  maxLength = 1000,
  placeholder = '',
  className = '',
}) {
  const textareaRef = useRef(null);
  const [mention, setMention] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const closeMenu = () => {
    setMention(null);
    setUsers([]);
    setActiveIndex(0);
  };

  const syncMention = (text, cursorPos) => {
    if (!enabled) return;
    const active = getActiveMention(text, cursorPos);
    if (!active) {
      closeMenu();
      return;
    }
    setMention(active);
    setActiveIndex(0);
  };

  useEffect(() => {
    if (!mention || !enabled) {
      setUsers([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await api.get('/share/users', {
          params: { q: mention.query },
        });
        if (cancelled) return;
        const list = res.data?.data?.users ?? res.data?.users ?? [];
        const filtered = Array.isArray(list)
          ? list.filter((u) => String(u?._id || u?.id) !== String(currentUserId))
          : [];
        setUsers(filtered.slice(0, 7));
      } catch {
        if (!cancelled) setUsers([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mention?.query, enabled, currentUserId]);

  const selectUser = (selectedUser) => {
    const username = selectedUser?.username;
    if (!username || !mention) return;

    const insertion = `@${username} `;
    const before = value.slice(0, mention.startIndex);
    const after = value.slice(mention.endIndex);
    const nextText = `${before}${insertion}${after}`;
    const nextCaret = before.length + insertion.length;

    onChange(nextText);
    closeMenu();

    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const handleKeyDown = (e) => {
    if (!mention || users.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % users.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev === 0 ? users.length - 1 : prev - 1));
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      selectUser(users[activeIndex] || users[0]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
    }
  };

  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        rows={rows}
        maxLength={maxLength}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          syncMention(e.target.value, e.target.selectionStart);
        }}
        onClick={(e) => syncMention(e.target.value, e.target.selectionStart)}
        onKeyDown={handleKeyDown}
        onBlur={() => setTimeout(closeMenu, 120)}
        placeholder={placeholder}
        className={className}
      />

      {mention && (
        <div
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {loading ? (
            <div className="px-3.5 py-2 text-xs text-slate-400 dark:text-slate-500">
              מחפש משתמשים...
            </div>
          ) : users.length === 0 ? (
            <div className="px-3.5 py-2 text-xs text-slate-400 dark:text-slate-500">
              לא נמצאו משתמשים תואמים
            </div>
          ) : (
            users.map((candidate, idx) => {
              const username = candidate.username || '';
              const displayName = candidate.displayName || username || 'משתמש';
              const isSelected = idx === activeIndex;

              return (
                <button
                  key={candidate._id || candidate.id || username || idx}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectUser(candidate);
                  }}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-2 text-right text-sm transition ${
                    isSelected
                      ? 'bg-sky-50 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'
                      : 'text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="truncate font-semibold">{displayName}</span>
                  {username && (
                    <span
                      className="shrink-0 text-xs text-slate-400 dark:text-slate-500"
                      dir="ltr"
                    >
                      @{username}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}