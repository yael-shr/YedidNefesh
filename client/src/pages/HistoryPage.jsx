import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
            if (!video) return null;

            return (
              <li key={entry._id}>
                <Link
                  to={`/watch/${video._id}`}
                  className="group flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:p-4"
                >
                  {video.thumbnailUrl && (
                    <div className="aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 sm:w-52">
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title || ''}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-2">
                    <h2 className="line-clamp-2 text-lg font-semibold leading-snug text-slate-900 transition group-hover:text-sky-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                      {video.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {video.channelId?.name || 'ערוץ'}
                      </span>
                      {video.categoryId?.name && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {video.categoryId.name}
                        </span>
                      )}
                    </div>

                    <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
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
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span>
                        נצפה לאחרונה:{' '}
                        {entry.watchedAt
                          ? new Date(entry.watchedAt).toLocaleString('he-IL')
                          : 'לא ידוע'}
                      </span>
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default HistoryPage;