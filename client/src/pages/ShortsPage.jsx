// client/src/pages/ShortsPage.jsx
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { getShortsApi } from '../services/videoService.js';

export default function ShortsPage() {
  const { i18n } = useTranslation();
  const location = useLocation(); // מקבל את המידע מ-navigate של דף הבית

  const [shorts, setShorts] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;
    const fetchShorts = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await getShortsApi(30);
        if (isActive && Array.isArray(data)) {
          setShorts(data);

          // מציאת האינדקס של הסרטון המדויק שנלחץ בדף הבית
          const targetShortId = location.state?.shortId;
          const targetIndex = location.state?.selectedIndex;

          if (targetShortId) {
            const foundIdx = data.findIndex(
              (s) => String(s._id) === String(targetShortId)
            );
            if (foundIdx !== -1) {
              setCurrentIndex(foundIdx);
            } else if (typeof targetIndex === 'number') {
              setCurrentIndex(targetIndex);
            }
          } else if (typeof targetIndex === 'number') {
            setCurrentIndex(targetIndex);
          }
        } else if (isActive) {
          setShorts([]);
        }
      } catch (err) {
        if (isActive) {
          console.error('שגיאה בטעינת פיד שורטס:', err);
          setError('לא ניתן לטעון את סרטוני השורטס כרגע');
        }
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchShorts();
    return () => {
      isActive = false;
    };
  }, [location.state]);

  const handleNext = () => {
    if (currentIndex < shorts.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center dir-rtl">
        <div className="h-96 w-72 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (error || shorts.length === 0) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center p-6 text-center dir-rtl">
        <div className="rounded-2xl bg-white p-8 shadow-sm dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            🎬 {i18n.language === 'en' ? 'No shorts available' : 'אין סרטוני שורטס זמינים'}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            {error || (i18n.language === 'en' ? 'No shorts have been published yet.' : 'עדיין לא פורסמו סרטוני שורטס במערכת.')}
          </p>
          <Link
            to="/"
            className="rounded-full bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 transition"
          >
            {i18n.language === 'en' ? 'Back to home' : 'חזרה לדף הבית'}
          </Link>
        </div>
      </div>
    );
  }

  const currentVideo = shorts[currentIndex];
  const channel = currentVideo.channelId || {};
  const category = currentVideo.categoryId || {};

  return (
    <main
      dir={i18n.language === 'en' ? 'ltr' : 'rtl'}
      className="flex h-[85vh] w-full items-center justify-center p-2 sm:p-4"
    >
      <div className="relative flex h-full max-h-[750px] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl bg-black shadow-2xl ring-1 ring-slate-800">

        {/* 1. נגן הווידאו */}
        <div className="relative h-full w-full bg-black">
          {currentVideo.youtubeVideoId ? (
            <iframe
              key={currentVideo.youtubeVideoId}
              title={currentVideo.title}
              src={`https://www.youtube.com/embed/${currentVideo.youtubeVideoId}?autoplay=1&rel=0&modestbranding=1`}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              {i18n.language === 'en' ? 'Shorts player unavailable' : 'נגן שורטס אינו זמין'}
            </div>
          )}

          {/* שכבת מידע וכפתורי אינטראקציה מעל הסרטון */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 text-white">

            {/* פרטי הערוץ והכותרת */}
            <div className="pointer-events-auto space-y-2 mb-2">
              <div className="flex items-center gap-2.5">
                <Link to={`/channel/${channel._id}`} className="shrink-0">
                  {channel.avatarUrl ? (
                    <img
                      src={channel.avatarUrl}
                      alt={channel.name}
                      className="h-9 w-9 rounded-full border border-white/40 object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
                      {(channel.name || (i18n.language === 'en' ? 'C' : 'ע')).charAt(0)}
                    </div>
                  )}
                </Link>

                <Link
                  to={`/channel/${channel._id}`}
                  className="text-xs font-bold text-white hover:underline truncate"
                >
                  @{channel.name || (i18n.language === 'en' ? 'Channel' : 'ערוץ תוכן')}
                </Link>

                {category.name && (
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                    {category.name}
                  </span>
                )}
              </div>

              <h1 className="text-xs font-medium text-slate-100 line-clamp-2 leading-snug">
                {currentVideo.title}
              </h1>
            </div>
          </div>
        </div>

        {/* 2. כפתורי ניווט אנכיים (שורט הבא / קודם) */}
        <div className="absolute left-3 top-1/2 flex -translate-y-1/2 flex-col gap-3 z-10">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentIndex === 0}
            title={i18n.language === 'en' ? 'Previous short' : 'שורט קודם'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900/80 text-white shadow-lg backdrop-blur-md hover:bg-slate-800 disabled:opacity-30 transition"
          >
            ▲
          </button>

          <span className="text-center text-[10px] font-bold text-white/80">
            {currentIndex + 1}/{shorts.length}
          </span>

          <button
            type="button"
            onClick={handleNext}
            disabled={currentIndex === shorts.length - 1}
            title={i18n.language === 'en' ? 'Next short' : 'שורט הבא'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900/80 text-white shadow-lg backdrop-blur-md hover:bg-slate-800 disabled:opacity-30 transition"
          >
            ▼
          </button>
        </div>

      </div>
    </main>
  );
}