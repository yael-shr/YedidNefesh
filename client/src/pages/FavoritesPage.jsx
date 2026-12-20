import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FavoriteButton from '../components/FavoriteButton';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';

const FavoritesPage = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadFavorites = async () => {
      try {
        const result = await getFavorites();
        if (isActive) {
          setFavorites(Array.isArray(result) ? result : []);
        }
      } catch (err) {
        if (isActive) {
          setError(getFavoriteErrorMessage(err, 'לא ניתן לטעון את הסרטונים השמורים'));
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadFavorites();
    return () => {
      isActive = false;
    };
  }, []);

  const handleFavoriteToggle = (videoId, isFavorite) => {
    if (!isFavorite) {
      setFavorites((current) =>
        current.filter((entry) => String(entry.video?._id) !== String(videoId))
      );
    }
  };

  if (loading) {
    return (
      <main dir="rtl" className="mx-auto max-w-6xl p-4 sm:p-6">
        <h1 className="mb-5 text-2xl font-bold text-slate-900">המועדפים שלי</h1>
        <p className="py-12 text-center text-slate-600">טוען סרטונים שמורים...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main dir="rtl" className="mx-auto max-w-6xl p-6 text-center">
        <h1 className="mb-3 text-2xl font-bold text-slate-900">המועדפים שלי</h1>
        <p role="alert" className="text-red-600">{error}</p>
      </main>
    );
  }

  return (
    <main dir="rtl" className="mx-auto max-w-6xl p-4 sm:p-6">
      <h1 className="mb-5 text-2xl font-bold text-slate-900">המועדפים שלי</h1>

      {favorites.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600">
          <p>עדיין לא שמרת סרטונים למועדפים.</p>
          <Link to="/" className="mt-3 inline-block font-semibold text-sky-700 hover:text-sky-900">
            חיפוש סרטונים
          </Link>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map((entry) => {
            const video = entry.video;
            if (!video?._id) return null;

            return (
              <li
                key={entry._id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <Link to={`/watch/${video._id}`} className="block">
                  <img
                    src={video.thumbnailUrl}
                    alt=""
                    className="aspect-video w-full bg-slate-100 object-cover"
                  />
                  <div className="p-4 pb-2">
                    <h2 className="line-clamp-2 font-semibold text-slate-900">
                      {video.title}
                    </h2>
                    <p className="mt-2 text-sm text-slate-600">
                      {video.channelId?.name || 'ערוץ'}
                      {video.categoryId?.name ? ` · ${video.categoryId.name}` : ''}
                    </p>
                  </div>
                </Link>
                <div className="px-4 pb-4">
                  <FavoriteButton
                    videoId={video._id}
                    isFavorite
                    onToggle={(nextIsFavorite) =>
                      handleFavoriteToggle(video._id, nextIsFavorite)
                    }
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
};

export default FavoritesPage;
