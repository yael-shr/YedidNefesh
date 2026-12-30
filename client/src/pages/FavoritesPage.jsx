import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import VideoCard from '../components/video/VideoCard';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';

const FavoritesPage = () => {
  const { t } = useTranslation();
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
      <main dir="rtl" className="mx-auto max-w-[1440px] py-2">
        <h1 className="mb-5 text-2xl font-bold text-[#0F172A] dark:text-white">{t('favorites.title')}</h1>
        <p className="py-12 text-center text-[#64748B] dark:text-[#94A3B8]">{t('favorites.loading')}</p>
      </main>
    );
  }

  if (error) {
    return (
      <main dir="rtl" className="mx-auto max-w-[1440px] py-6 text-center">
        <h1 className="mb-3 text-2xl font-bold text-[#0F172A] dark:text-white">{t('favorites.title')}</h1>
        <p role="alert" className="text-[#D81B45] dark:text-rose-400">{error}</p>
      </main>
    );
  }

  return (
    <main dir="rtl" className="mx-auto max-w-[1440px] space-y-6 pb-10">
      <div className="flex items-center justify-between border-b border-stone-200/80 pb-4 dark:border-slate-800/60">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D81B45]" />
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {t('favorites.title')}
          </h1>
        </div>
        <span className="rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
          {favorites.length} {t('favorites.videoCount')}
        </span>
      </div>

      {favorites.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-[#475569] shadow-sm dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8]">
          <p>{t('favorites.empty')}</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
          >
            {t('favorites.searchVideos')}
          </Link>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favorites.map((entry) => {
            const video = entry.video;
            if (!video?._id) return null;

            return (
              <li key={entry._id}>
                <VideoCard
                  video={video}
                  isFavorite
                  onFavoriteToggle={(nextIsFavorite) =>
                    handleFavoriteToggle(video._id, nextIsFavorite)
                  }
                  favoriteClassName="px-4 pb-4"
                />
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
};

export default FavoritesPage;
