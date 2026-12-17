const VideoPlayer = ({ youtubeVideoId, title, status }) => {
  const isUnavailable =
    status === 'private' || status === 'hidden' || status === 'deleted';
  const isBlockedEmbed = status === 'blocked_embed' || !youtubeVideoId;

  if (isUnavailable) {
    return (
      <div
        dir="rtl"
        className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-100 p-6 text-center text-slate-900 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-white"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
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
        <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">
          ייתכן שהסרטון הוגדר כפרטי, הוסתר או הוסר מהמערכת.
        </p>
      </div>
    );
  }

  if (isBlockedEmbed) {
    return (
      <div
        dir="rtl"
        className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-100 p-6 text-center text-slate-900 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-white"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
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
        <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">
          בעל הסרטון הגביל הטמעה באתרים חיצוניים, או שמזהה הווידאו אינו זמין כרגע.
        </p>
        {youtubeVideoId && (
          <a
            href={`https://www.youtube.com/watch?v=${youtubeVideoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
          >
            צפייה ישירה ב-YouTube
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-sm dark:border-slate-800">
      <iframe
        className="h-full w-full"
        src={`https://www.youtube.com/embed/${youtubeVideoId}?rel=0`}
        title={title || 'נגן סרטון'}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
};

export default VideoPlayer;