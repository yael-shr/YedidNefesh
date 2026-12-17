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
      <main dir="rtl" className="mx-auto max-w-5xl p-4 sm:p-6">
        <h1 className="mb-5 text-2xl font-bold text-gray-900">היסטוריית צפייה</h1>
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-xl bg-gray-200" />
          ))}
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main dir="rtl" className="mx-auto max-w-5xl p-6 text-center">
        <h1 className="mb-2 text-2xl font-bold text-gray-900">היסטוריית צפייה</h1>
        <p role="alert" className="text-red-600">{error}</p>
      </main>
    );
  }

  return (
    <main dir="rtl" className="mx-auto max-w-5xl p-4 sm:p-6">
      <h1 className="mb-5 text-2xl font-bold text-gray-900">היסטוריית צפייה</h1>

      {history.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-gray-600">
          עדיין לא צפית בסרטונים.
        </p>
      ) : (
        <ul className="space-y-3">
          {history.map((entry) => {
            const video = entry.video;
            return (
              <li key={entry._id}>
                <Link
                  to={`/watch/${video._id}`}
                  className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm transition hover:shadow-md sm:flex-row"
                >
                  {video.thumbnailUrl && (
                    <img
                      src={video.thumbnailUrl}
                      alt=""
                      className="aspect-video w-full rounded-lg object-cover sm:w-48"
                    />
                  )}
                  <div className="min-w-0">
                    <h2 className="line-clamp-2 text-lg font-semibold text-gray-900">
                      {video.title}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                      {video.channelId?.name || 'ערוץ'}
                      {video.categoryId?.name ? ` · ${video.categoryId.name}` : ''}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                      נצפה לאחרונה:{' '}
                      {entry.watchedAt
                        ? new Date(entry.watchedAt).toLocaleString('he-IL')
                        : 'לא ידוע'}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
};

export default HistoryPage;
