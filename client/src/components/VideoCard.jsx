import { Link } from 'react-router-dom';
import FavoriteButton from './FavoriteButton';

const VideoCard = ({
  video,
  variant = 'grid',
  showViews = false,
  isFavorite,
  favoriteDisabled = false,
  onFavoriteToggle,
  onFavoriteError,
  favoriteClassName = '',
  onEdit,
  onDelete,
  isDeleting = false,
  watchedAt,
}) => {
  const channelId =
    video.channelId?._id ||
    video.channel?._id ||
    (typeof video.channelId === 'string' ? video.channelId : null);
  const channelName = video.channelId?.name || video.channel?.name || 'ערוץ';
  const categoryName = video.categoryId?.name;
  const hasFavoriteButton = typeof isFavorite === 'boolean';

  const stopActionPropagation = (event) => {
    event.stopPropagation();
  };

  const channelLink = channelId ? (
    <Link
      to={`/channel/${channelId}`}
      onClick={stopActionPropagation}
      className="text-sm text-slate-600 hover:text-sky-700 dark:text-slate-400 dark:hover:text-sky-400"
    >
      {channelName}
    </Link>
  ) : (
    <span className="text-sm text-slate-600 dark:text-slate-400">
      {channelName}
    </span>
  );

  if (variant === 'horizontal') {
    return (
      <article className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:p-4">
        <Link
          to={`/watch/${video._id}`}
          className="group flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center"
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
            {categoryName && (
              <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {categoryName}
              </span>
            )}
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
                {watchedAt
                  ? new Date(watchedAt).toLocaleString('he-IL')
                  : 'לא ידוע'}
              </span>
            </p>
          </div>
        </Link>

        <div className="flex min-w-0 items-center sm:w-52">
          {channelLink}
        </div>
      </article>
    );
  }

  const isChannelVariant = variant === 'channel';

  return (
    <article
      className={
        isChannelVariant
          ? 'group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
          : 'relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900'
      }
    >
      <Link to={`/watch/${video._id}`} className="group block">
        <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
          <img
            src={video.thumbnailUrl}
            alt={isChannelVariant ? video.title || '' : ''}
            className={`h-full w-full object-cover ${
              isChannelVariant ? 'transition duration-300 group-hover:scale-[1.03]' : ''
            }`}
          />
          {isChannelVariant && video.status === 'draft' && (
            <span className="absolute right-2.5 top-2.5 rounded-full border border-slate-300 bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-slate-900 shadow-xs">
              טיוטה
            </span>
          )}
        </div>
        <div className={isChannelVariant ? 'p-4 pb-2' : 'p-4'}>
          <h2
            className={`line-clamp-2 font-semibold text-slate-900 dark:text-slate-100 ${
              isChannelVariant
                ? 'leading-snug transition group-hover:text-slate-700 dark:group-hover:text-white'
                : ''
            }`}
          >
            {video.title}
          </h2>
          {!isChannelVariant && categoryName && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {categoryName}
            </p>
          )}
          {showViews && typeof video.viewsCount === 'number' && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {video.viewsCount.toLocaleString('he-IL')} צפיות
            </p>
          )}
        </div>
      </Link>

      {isChannelVariant ? (
        <div>
          <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-2">
            {channelLink}
            {typeof video.viewsCount === 'number' && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {video.viewsCount.toLocaleString('he-IL')} צפיות
              </span>
            )}
          </div>
          {(onEdit || onDelete) && (
            <div
              onClick={stopActionPropagation}
              className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/90 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              {onEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-800 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  עריכה
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={onDelete}
                  className="rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/50"
                >
                  {isDeleting ? 'מוחק...' : 'מחיקה'}
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 px-4 pb-4">
          {channelLink}
        </div>
      )}

      {hasFavoriteButton && (
        <div
          onClick={stopActionPropagation}
          className={
            favoriteClassName ||
            (isChannelVariant ? 'px-4 pb-4' : 'absolute left-2 top-2')
          }
        >
          <FavoriteButton
            videoId={video._id}
            isFavorite={isFavorite}
            disabled={favoriteDisabled}
            onToggle={onFavoriteToggle}
            onError={onFavoriteError}
          />
        </div>
      )}
    </article>
  );
};

export default VideoCard;
