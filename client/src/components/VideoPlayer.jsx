const VideoPlayer = ({ youtubeVideoId, title, status }) => {
  const isUnavailable =
    status === 'private' || status === 'hidden' || status === 'deleted';
  const isBlockedEmbed = status === 'blocked_embed' || !youtubeVideoId;

  if (isUnavailable) {
    return (
      <div
        dir="rtl"
        className="w-full aspect-video rounded-xl bg-gray-900 text-white flex flex-col items-center justify-center p-6 text-center gap-2"
      >
        <p className="text-lg font-semibold">סרטון זה אינו זמין לצפייה</p>
        <p className="text-sm text-gray-300 max-w-md">
          ייתכן שהסרטון הוגדר כפרטי, הוסתר או הוסר מהמערכת.
        </p>
      </div>
    );
  }

  if (isBlockedEmbed) {
    return (
      <div
        dir="rtl"
        className="w-full aspect-video rounded-xl bg-gray-900 text-white flex flex-col items-center justify-center p-6 text-center gap-3"
      >
        <p className="text-lg font-semibold">
          לא ניתן להציג סרטון זה בנגן המוטמע
        </p>
        <p className="text-sm text-gray-300 max-w-md">
          בעל הסרטון הגביל הטמעה באתרים חיצוניים, או שמזהה הווידאו אינו זמין כרגע.
        </p>
        {youtubeVideoId && (
          <a
            href={`https://www.youtube.com/watch?v=${youtubeVideoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition"
          >
            צפייה ישירה ב-YouTube
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="w-full aspect-video rounded-xl overflow-hidden bg-black shadow">
      <iframe
        className="w-full h-full"
        src={`https://www.youtube.com/embed/${youtubeVideoId}?rel=0`}
        title={title || 'נגן סרטון'}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
};

export default VideoPlayer;