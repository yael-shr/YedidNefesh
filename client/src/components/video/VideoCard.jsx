import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import FavoriteButton from '../social/FavoriteButton';
import { translateCategoryName } from '../../i18n/categoryNames';
import { timeAgo } from '../../utils/timeAgo';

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
  const { t, i18n } = useTranslation();
  const isChannelVariant = variant === 'channel';
  const channelId =
    video.channelId?._id ||
    video.channel?._id ||
    (typeof video.channelId === 'string' ? video.channelId : null);
  const channelName =
    video.channelId?.name ||
    video.channel?.name ||
    (typeof video.channel === 'string' ? video.channel : '') ||
    (typeof video.channelName === 'string' ? video.channelName : '') ||
    t('videoCard.channel');
  const categoryName = translateCategoryName(
    video.categoryId?.name,
    i18n.language
  );
  const hasFavoriteButton = typeof isFavorite === 'boolean';

  const stopActionPropagation = (event) => {
    event.stopPropagation();
  };

  const uploaderPrefix = !isChannelVariant ? (
    <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]">
      {t('videoCard.uploadedBy')}{' '}
    </span>
  ) : null;

  const channelLink = channelId ? (
    <Link
      to={`/channel/${channelId}`}
      onClick={stopActionPropagation}
      className="text-sm font-medium text-[#475569] transition hover:text-[#D81B45] dark:text-[#94A3B8] dark:hover:text-rose-400"
    >
      {uploaderPrefix}
      <span>{channelName}</span>
    </Link>
  ) : (
    <span className="text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
      {uploaderPrefix}
      <span>{channelName}</span>
    </span>
  );

  if (variant === 'horizontal') {
    return (
      <article className="flex flex-col gap-4 rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-sm transition hover:border-[#D81B45]/25 hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33] dark:hover:border-[#D81B45]/35 sm:flex-row sm:items-center sm:p-4">
        <Link
          to={`/watch/${video._id}`}
          className="group flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center"
        >
          {video.thumbnailUrl && (
            <div className="aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-stone-100 dark:bg-[#0F1629] sm:w-52">
              <img
                src={video.thumbnailUrl}
                alt={video.title || ''}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
              />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="line-clamp-2 text-lg font-semibold leading-snug text-[#0F172A] transition group-hover:text-[#D81B45] dark:text-white dark:group-hover:text-rose-400">
              {video.title}
            </h2>
            {categoryName && (
              <span className="inline-block rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
                {categoryName}
              </span>
            )}
            <p className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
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
                {t('videoCard.lastWatched')}:{' '}
                {watchedAt
                  ? new Date(watchedAt).toLocaleString(
                      i18n.language === 'en' ? 'en-US' : 'he-IL'
                    )
                  : t('videoCard.unknown')}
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

  return (
    <article
      className={
        isChannelVariant
          ? 'group flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#D81B45]/30 hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33] dark:hover:border-[#D81B45]/35 dark:hover:shadow-[0_10px_28px_-14px_rgba(216,27,69,0.3)]'
          : 'group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#D81B45]/30 hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33] dark:hover:border-[#D81B45]/35 dark:hover:shadow-[0_10px_28px_-14px_rgba(216,27,69,0.3)]'
      }
    >
      <Link to={`/watch/${video._id}`} className="group block">
        <div className="relative aspect-video w-full overflow-hidden bg-stone-100 dark:bg-[#0F1629]">
          <img
            src={video.thumbnailUrl}
            alt={isChannelVariant ? video.title || '' : ''}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
          {isChannelVariant && video.status === 'draft' && (
            <span className="absolute right-2.5 top-2.5 rounded-full border border-amber-300/80 bg-amber-50/95 px-2.5 py-0.5 text-xs font-semibold text-[#92400E] shadow-xs dark:border-amber-500/30 dark:bg-[#0F1629]/90 dark:text-amber-300">
              {t('videoCard.draft')}
            </span>
          )}
        </div>
        <div className={isChannelVariant ? 'p-4 pb-2' : 'p-4 pb-2.5'}>
          <h2 className="line-clamp-2 font-semibold leading-snug text-[#0F172A] transition group-hover:text-[#D81B45] dark:text-white dark:group-hover:text-rose-400">
            {video.title}
          </h2>
          {!isChannelVariant && categoryName && (
            <span className="mt-2 inline-block rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
              {categoryName}
            </span>
          )}
          {showViews && typeof video.viewsCount === 'number' && (
            <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {video.viewsCount.toLocaleString(
                i18n.language === 'en' ? 'en-US' : 'he-IL'
              )} {i18n.language === 'en' ? 'views' : 'צפיות'}
            </p>
          )}
          {video.createdAt && (
            <p className="mt-1 text-xs text-[#94A3B8] dark:text-[#64748B]">
              {timeAgo(video.createdAt, i18n.language)}
            </p>
          )}
        </div>
      </Link>

      {isChannelVariant ? (
        <div>
          <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-2">
            {channelLink}
            {typeof video.viewsCount === 'number' && (
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {video.viewsCount.toLocaleString(
                  i18n.language === 'en' ? 'en-US' : 'he-IL'
                )} {i18n.language === 'en' ? 'views' : 'צפיות'}
              </span>
            )}
          </div>
          {(onEdit || onDelete) && (
            <div
              onClick={stopActionPropagation}
              className="flex items-center justify-end gap-2 border-t border-stone-200/70 bg-stone-50/80 px-4 py-2.5 dark:border-slate-800/60 dark:bg-[#111829]"
            >
              {onEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="rounded-full border border-stone-300 bg-white px-3.5 py-1 text-xs font-medium text-[#0F172A] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#161F33] dark:text-slate-200 dark:hover:bg-[#1D2840]"
                >
                  {t('videoCard.edit')}
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={onDelete}
                  className="rounded-full border border-rose-200 bg-white px-3.5 py-1 text-xs font-medium text-[#D81B45] transition hover:bg-rose-50 disabled:opacity-50 dark:border-[#D81B45]/30 dark:bg-[#161F33] dark:text-rose-400 dark:hover:bg-[#D81B45]/15"
                >
                  {isDeleting ? t('videoCard.deleting') : t('videoCard.delete')}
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
            (isChannelVariant ? 'px-4 pb-4' : 'absolute left-2.5 top-2.5')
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
