import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import logoLight from '../../assets/logo-light.png';
import logoDark from '../../assets/logo-dark.png';

const VideoPlayer = ({ youtubeVideoId, title, status }) => {
  const { i18n } = useTranslation();
  const [started, setStarted] = useState(false);
  const isUnavailable =
    status === 'private' || status === 'hidden' || status === 'deleted';
  const isBlockedEmbed = status === 'blocked_embed' || !youtubeVideoId;

  if (isUnavailable) {
    return (
      <div
        dir="rtl"
        className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200/80 bg-stone-100 p-6 text-center text-[#0F172A] shadow-sm dark:border-slate-800/60 dark:bg-[#161F33] dark:text-white"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-stone-200 text-[#475569] dark:bg-[#0F1629] dark:text-[#94A3B8]">
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
            />
          </svg>
        </div>
        <p className="text-lg font-bold">סרטון זה אינו זמין לצפייה</p>
        <p className="max-w-md text-sm text-[#475569] dark:text-[#94A3B8]">
          ייתכן שהסרטון הוגדר כפרטי, הוסתר או הוסר מהמערכת.
        </p>
      </div>
    );
  }

  if (isBlockedEmbed) {
    return (
      <div
        dir="rtl"
        className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200/80 bg-stone-100 p-6 text-center text-[#0F172A] shadow-sm dark:border-slate-800/60 dark:bg-[#161F33] dark:text-white"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D81B45]/10 text-[#D81B45] dark:bg-[#D81B45]/15 dark:text-rose-400">
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
        </div>
        <p className="text-lg font-bold">
          לא ניתן להציג סרטון זה בנגן המוטמע
        </p>
        <p className="max-w-md text-sm text-[#475569] dark:text-[#94A3B8]">
          בעל הסרטון הגביל הטמעה באתרים חיצוניים, או שמזהה הווידאו אינו זמין כרגע.
        </p>
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-stone-200/80 bg-black shadow-sm dark:border-slate-800/60">
      {started ? (
        <>
          <>
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}?rel=0&iv_load_policy=3&autoplay=1&mute=0&modestbranding=1&controls=1&disablekb=0`}
              title={title || 'נגן סרטון'}
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[50px] sm:h-[58px]"
            >
              <div className="absolute bottom-2 left-2 flex h-[46px] w-[300px] items-center justify-center rounded-xl border border-white/15 bg-black/70 px-3 py-1.5 shadow-lg backdrop-blur-md sm:left-3 sm:h-[52px] sm:w-[440px] sm:px-4">
                <img
                  src={logoLight}
                  alt=""
                  className="h-9 w-auto object-contain dark:hidden sm:h-10"
                />
                <img
                  src={logoDark}
                  alt=""
                  className="hidden h-9 w-auto object-contain dark:block sm:h-10"
                />
              </div>
            </div>
          </>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setStarted(true)}
          aria-label={title ? `נגן את ${title}` : 'נגן סרטון'}
          className="group absolute inset-0 h-full w-full overflow-hidden bg-black text-right"
        >
          <img
            src={`https://i.ytimg.com/vi/${youtubeVideoId}/hqdefault.jpg`}
            alt={title || 'תמונת מקדימה לסרטון'}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />

          <div className="absolute bottom-4 left-4 z-10 flex h-[44px] items-center rounded-xl border border-white/20 bg-black/70 px-3 shadow-lg backdrop-blur-md sm:bottom-5 sm:left-5 sm:h-[52px] sm:px-4">
            {i18n.language === 'en' ? (
              <span dir="ltr" className="text-sm font-black tracking-[0.08em] text-white">
                YEDID NEFESH
              </span>
            ) : (
              <>
                <img
                  src={logoLight}
                  alt="ידיד נפש"
                  className="h-7 w-auto object-contain dark:hidden sm:h-8"
                />
                <img
                  src={logoDark}
                  alt="ידיד נפש"
                  className="hidden h-7 w-auto object-contain dark:block sm:h-8"
                />
              </>
            )}
          </div>

          <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#D81B45] text-white shadow-2xl shadow-black/40 transition group-hover:scale-105 sm:h-20 sm:w-20">
            <svg
              className="mr-[-3px] h-7 w-7 sm:h-9 sm:w-9"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
};

export default VideoPlayer;