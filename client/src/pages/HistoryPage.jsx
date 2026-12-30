import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import VideoCard from '../components/video/VideoCard';
import {
  clearWatchHistory,
  getWatchHistory,
  removeSelectedFromHistory,
} from '../services/videoService';

const HistoryPage = () => {
  const { t, i18n } = useTranslation();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadHistory = async () => {
      try {
        const entries = await getWatchHistory();
        if (isActive) {
          setHistory(Array.isArray(entries) ? entries : []);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err?.response?.data?.error?.message ||
              err?.message ||
              t('history.watchError')
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadHistory();
    return () => {
      isActive = false;
    };
  }, [t]);

  const validVideos = history.map((entry) => entry.video).filter((v) => v?._id);
  const allVideoIds = validVideos.map((v) => String(v._id));
  const isAllSelected =
    allVideoIds.length > 0 && allVideoIds.every((id) => selectedIds.has(id));

  const toggleSelect = (videoId) => {
    if (isDeleting) return;
    const strId = String(videoId);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(strId)) {
        next.delete(strId);
      } else {
        next.add(strId);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (isDeleting) return;
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allVideoIds));
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0 || isDeleting) return;

    const count = selectedIds.size;
    const isFullClear = count === history.length;
    const confirmed = window.confirm(
      isFullClear
        ? t('history.deleteAllConfirm')
        : t('history.deleteSelectedConfirm', { count })
    );
    if (!confirmed) return;

    setIsDeleting(true);
    setActionError('');
    try {
      const idsArray = Array.from(selectedIds);
      if (isFullClear) {
        await clearWatchHistory();
        setHistory([]);
      } else {
        await removeSelectedFromHistory(idsArray);
        setHistory((prev) =>
          prev.filter((entry) => !selectedIds.has(String(entry.video?._id)))
        );
      }
      setSelectedIds(new Set());
    } catch (err) {
      setActionError(
        err?.response?.data?.error?.message ||
          err?.message ||
          t('history.deleteError')
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-5 pb-10">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-stone-200/80 dark:bg-[#161F33]" />
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="flex flex-col gap-4 rounded-2xl border border-stone-200/80 bg-white p-4 animate-pulse dark:border-slate-800/60 dark:bg-[#161F33] sm:flex-row"
            >
              <div className="aspect-video w-full shrink-0 rounded-xl bg-stone-200/80 dark:bg-slate-800/70 sm:w-52" />
              <div className="flex-1 space-y-3 py-1">
                <div className="h-5 w-3/4 rounded bg-stone-200/80 dark:bg-slate-800/70" />
                <div className="h-4 w-1/3 rounded bg-stone-200/80 dark:bg-slate-800/70" />
                <div className="h-3 w-1/4 rounded bg-stone-200/80 dark:bg-slate-800/70" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto flex min-h-[45vh] max-w-xl flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200/80 bg-white p-8 text-center shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
        <h1 className="text-xl font-bold text-[#0F172A] dark:text-white">{t('history.title')}</h1>
        <p role="alert" className="text-sm font-medium text-[#D81B45] dark:text-rose-400">
          {error}
        </p>
        <Link
          to="/"
          className="mt-2 rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
        >
          {t('history.backHome')}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200/80 pb-4 dark:border-slate-800/60">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D81B45]" />
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {t('history.title')}
          </h1>
          <span className="rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
            {history.length} {t('history.videosCount')}
          </span>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSelectAll}
              disabled={isDeleting}
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] shadow-xs transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-[#161F33] dark:text-slate-200 dark:hover:bg-[#1D2840]"
            >
              <input
                type="checkbox"
                readOnly
                checked={isAllSelected}
                className="h-4 w-4 rounded border-stone-300 text-[#D81B45] accent-[#D81B45] pointer-events-none"
              />
              <span>{isAllSelected ? t('history.deselectAll') : t('history.selectAll')}</span>
            </button>

            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={handleDeleteSelected}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D81B45] px-4 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg
                  className="h-3.5 w-3.5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                <span>
                  {isDeleting
                    ? t('common.delete')
                    : i18n.language === 'en'
                      ? `Delete selected (${selectedIds.size})`
                      : `מחק נבחרים (${selectedIds.size})`}
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/90 p-3 text-sm text-[#D81B45] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="text-xs font-semibold underline hover:no-underline"
          >
            סגור
          </button>
        </div>
      )}

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center shadow-sm dark:border-slate-800/80 dark:bg-[#161F33]">
          <p className="text-base text-[#475569] dark:text-[#94A3B8]">
            עדיין לא צפית בסרטונים.
          </p>
          <Link
            to="/"
            className="rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
          >
            לצפייה בתכנים
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {history.map((entry) => {
            const video = entry.video;
            if (!video?._id) return null;

            const isSelected = selectedIds.has(String(video._id));

            return (
              <li
                key={entry._id}
                className={`relative flex items-center gap-3 rounded-2xl transition duration-150 ${
                  isSelected
                    ? 'ring-2 ring-[#D81B45] ring-offset-2 dark:ring-offset-[#0B1120]'
                    : ''
                }`}
              >
                <div className="flex shrink-0 items-center justify-center pr-1 sm:pr-2">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(video._id)}
                    disabled={isDeleting}
                    aria-label={`בחר ${video.title || 'סרטון'}`}
                    className="h-5 w-5 rounded border-stone-300 text-[#D81B45] accent-[#D81B45] focus:ring-[#D81B45] cursor-pointer disabled:cursor-not-allowed"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <VideoCard
                    video={video}
                    variant="horizontal"
                    watchedAt={entry.watchedAt}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default HistoryPage;