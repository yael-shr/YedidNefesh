import logoLight from '../../assets/logo-light.png';
import logoDark from '../../assets/logo-dark.png';

const VideoPlayer = ({ youtubeVideoId, title, status }) => {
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
      <iframe
        className="h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}?rel=0&iv_load_policy=3`}
        title={title || 'נגן סרטון'}
        sandbox="allow-scripts allow-same-origin allow-presentation"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-[58px] items-center justify-center border-t border-stone-200/60 bg-white/95 px-4 shadow-[0_-8px_24px_rgba(15,23,42,0.12)] backdrop-blur-sm sm:h-[68px] dark:border-slate-700/80 dark:bg-[#161F33]/95"
      >
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={logoLight}
            alt=""
            className="h-7 w-auto object-contain dark:hidden sm:h-9"
          />
          <img
            src={logoDark}
            alt=""
            className="hidden h-7 w-auto object-contain dark:block sm:h-9"
          />
          {title && (
            <span className="hidden max-w-[280px] truncate text-xs font-semibold text-[#475569] sm:block dark:text-slate-300">
              {title}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;