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
        <div className="h-8 w-44 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 animate-pulse dark:border-slate-800 dark:bg-slate-900 sm:flex-row"
            >
              <div className="aspect-video w-full shrink-0 rounded-xl bg-slate-200 dark:bg-slate-800 sm:w-52" />
              <div className="flex-1 space-y-3 py-1">
                <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-1/4 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto flex min-h-[45vh] max-w-xl flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">היסטוריית צפייה</h1>
        <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
        <Link
          to="/"
          className="mt-2 rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
        >
          חזרה לדף הבית
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          היסטוריית צפייה
        </h1>
        <span className="rounded-full bg-slate-200/70 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {history.length} סרטונים
        </span>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base text-slate-600 dark:text-slate-400">
            עדיין לא צפית בסרטונים.
          </p>
          <Link
            to="/"
            className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-sky-600 dark:hover:bg-sky-700"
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