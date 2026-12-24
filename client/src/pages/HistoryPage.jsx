import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import { getWatchHistory } from '../services/videoService';

const HistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
              'לא ניתן לטעון את היסטוריית הצפייה'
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
  }, []);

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
        <h1 className="text-xl font-bold text-[#0F172A] dark:text-white">היסטוריית צפייה</h1>
        <p role="alert" className="text-sm font-medium text-[#D81B45] dark:text-rose-400">
          {error}
        </p>
        <Link
          to="/"
          className="mt-2 rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
        >
          חזרה לדף הבית
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <div className="flex items-center justify-between border-b border-stone-200/80 pb-4 dark:border-slate-800/60">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D81B45]" />
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            היסטוריית צפייה
          </h1>
        </div>
        <span className="rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
          {history.length} סרטונים
        </span>
      </div>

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

            return (
              <li key={entry._id}>
                <VideoCard
                  video={video}
                  variant="horizontal"
                  watchedAt={entry.watchedAt}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default HistoryPage;