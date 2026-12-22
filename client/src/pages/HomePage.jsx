import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHealthStatus, getCategories, getFeed } from '../services/feedService';

export default function HomePage() {
  const navigate = useNavigate();

  const [apiStatus, setApiStatus] = useState('בודק חיבור לשרת...');
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    getHealthStatus()
      .then((data) => {
        if (active) {
          setApiStatus(data?.data?.message || 'מחובר');
        }
      })
      .catch(() => {
        if (active) {
          setApiStatus('שגיאה בחיבור לשרת');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    getCategories()
      .then((data) => {
        if (!active) return;
        const list =
          [
            data,
            data?.categories,
            data?.items,
            data?.data,
            data?.data?.categories,
            data?.data?.items,
          ].find(Array.isArray) || [];
        setCategories(list);
      })
      .catch(() => {
        // Continue even if the categories route is not configured yet
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadFeed() {
      try {
        setLoading(true);
        setError(null);

        const res = await getFeed({
          categoryId: selectedCategory,
          page,
          limit: 30,
        });

        if (!active) return;

        const list = Array.isArray(res?.items) ? res.items : res?.data?.items || [];
        setItems((prev) => (page === 1 ? list : [...prev, ...list]));
        setHasMore(Boolean(res?.hasMore ?? res?.data?.hasMore));
      } catch (err) {
        if (active) {
          setError('שגיאה בטעינת הפיד');
          console.error('Failed to load feed:', err);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadFeed();
    return () => {
      active = false;
    };
  }, [selectedCategory, page]);

  const handleSelectCategory = (categoryId) => {
    if ((categoryId ?? null) === (selectedCategory ?? null) && page === 1) return;
    setSelectedCategory(categoryId);
    setPage(1);
    setItems([]);
  };

  return (
    <div dir="rtl" className="min-h-screen p-8 text-right">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">YedidNefesh</h1>
        <p className="mt-1 text-xs text-slate-500">סטטוס API: {apiStatus}</p>
      </div>

      {/* Category bar */}
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => handleSelectCategory(null)}
          className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
            !selectedCategory
              ? 'bg-slate-900 text-white'
              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
          }`}
        >
          הכל
        </button>

        {categories.map((cat) => {
          const id = String(cat._id || cat.id);
          const isActive = String(selectedCategory) === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectCategory(id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Loading skeleton */}
      {loading && page === 1 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white p-2"
            >
              <div className="aspect-video w-full rounded-lg bg-slate-200" />
              <div className="mt-3 h-4 w-4/5 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-1/2 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
          {error}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && items.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600">
          אין סרטונים בקטגוריה זו
        </div>
      )}

      {/* Video grid */}
      {!error && items.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((entry, idx) => {
              const video = entry.video || entry;
              return (
                <div
                  key={video._id || idx}
                  onClick={() => navigate(`/watch/${video._id}`)}
                  className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-md"
                >
                  <img
                    src={video.thumbnailUrl}
                    alt={video.title}
                    className="aspect-video w-full object-cover"
                  />
                  <div className="p-3">
                    <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">
                      {video.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {video.channel || 'ערוץ'} • {video.viewsCount ?? 0} צפיות
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {hasMore && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                disabled={loading}
                onClick={() => setPage((prev) => prev + 1)}
                className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {loading ? 'טוען...' : 'טען עוד'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}