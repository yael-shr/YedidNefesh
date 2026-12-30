import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { translateCategoryName } from '../i18n/categoryNames';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useWatchPage } from '../hooks/useWatchPage';
import { timeAgo } from '../utils/timeAgo';
import FavoriteButton from '../components/social/FavoriteButton';
import LikeDislikeButton from '../components/social/LikeDislikeButton';
import CommentSection from '../components/social/CommentSection';
import ScheduledForumSection from '../components/social/ScheduledForumSection';
import VideoPlayer from '../components/video/VideoPlayer';
import RelatedVideosSidebar from '../components/video/RelatedVideosSidebar';
import PreRollAdModal from '../components/advertiser/PreRollAdModal';
import CompanionAdBanner from '../components/advertiser/CompanionAdBanner';
import ShareVideoModal from '../components/video/ShareVideoModal';
import ReportModal from '../components/common/ReportModal';

const WatchPage = () => {
  const { t, i18n } = useTranslation();
  const [isReportOpen, setIsReportOpen] = useState(false);
  const { videoId } = useParams();
  const location = useLocation();
  const auth = useAuth();
  const { user, isAuthenticated } = auth;
  const isGuest = !isAuthenticated;
  const [isShareOpen, setIsShareOpen] = useState(false);
  const {
    video,
    loading,
    error,
    viewError,
    reactionState,
    setReactionState,
    favoriteStatus,
    setFavoriteStatus,
    favoritesError,
    adStatus,
    preRollAds,
    companionAd = null,
    completeAd,
  } = useWatchPage(videoId, location.state, auth);

  if (loading && !video) {
    return <WatchPageLoading />;
  }

  if (!video) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
        <h1 className="text-xl font-bold text-[#0F172A] dark:text-white">
          {error || t('watch.notFound')}
        </h1>
        <Link
          to="/"
          className="rounded-full bg-[#D81B45] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B01235] active:scale-95"
        >
          {t('watch.backHome')}
        </Link>
      </div>
    );
  }

  const activeVideoId = video._id || videoId;
  const currentUserId = String(user?._id || '');
  const isAdmin = user?.roles?.includes('admin') || user?.role === 'admin';
  const rawOwnerId =
    video.channelId?.ownerId?._id ||
    video.channelId?.ownerId ||
    video.channel?.ownerId?._id ||
    video.channel?.ownerId ||
    video.ownerId?._id ||
    video.ownerId ||
    null;
  const isChannelOwner =
    Boolean(currentUserId) &&
    Boolean(rawOwnerId) &&
    String(rawOwnerId) === currentUserId;
  const canViewDislikes = Boolean(isChannelOwner || isAdmin);
  const isFavorite =
    isAuthenticated &&
    favoriteStatus.videoId === String(activeVideoId) &&
    favoriteStatus.userId === currentUserId &&
    favoriteStatus.isFavorite;
  const favoritesLoading =
    isAuthenticated &&
    (favoriteStatus.videoId !== String(activeVideoId) ||
      favoriteStatus.userId !== currentUserId);
  const favoriteError =
    favoritesError?.videoId === String(activeVideoId) &&
    favoritesError?.userId === currentUserId
      ? favoritesError.message
      : '';

  const channelId =
    video.channelId?._id ||
    video.channel?._id ||
    (typeof video.channelId === 'string' ? video.channelId : null);
  const channelName = video.channelId?.name || video.channel?.name || '';
  const categoryName = translateCategoryName(
    video.categoryId?.name || video.category?.name || '',
    i18n.language
  );
  const views =
    typeof video.viewsCount === 'number'
      ? video.viewsCount
      : typeof video.views === 'number'
        ? video.views
        : null;
  const initialLikesCount =
    reactionState?.likesCount ??
    video.likesCount ??
    video.likes ??
    0;
  const initialDislikesCount =
    reactionState?.dislikesCount ??
    video.dislikesCount ??
    video.dislikes ??
    0;
  const initialLiked = reactionState
    ? Boolean(reactionState.liked)
    : Boolean(video.userReaction === 'like' || video.isLiked || video.liked);
  const initialDisliked = reactionState
    ? Boolean(reactionState.disliked)
    : Boolean(
        video.userReaction === 'dislike' || video.isDisliked || video.disliked
      );

  return (
    <div dir="rtl" className="mx-auto w-full max-w-[1700px] pb-12">
      {adStatus === 'showing' && preRollAds.length > 0 && (
        <PreRollAdModal
          key={videoId}
          ads={preRollAds}
          isGuest={isGuest}
          onAdComplete={completeAd}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* העמודה הראשית: נגן, פרטים, תיאור, תגובות ופורום */}
        <div className="space-y-6 lg:col-span-8 xl:col-span-9">
          {/* נגן הווידאו */}
          <div className="overflow-hidden rounded-2xl bg-black shadow-lg ring-1 ring-slate-900/10 dark:ring-white/5">
            {adStatus === 'loading' ? (
              <div className="aspect-video w-full animate-pulse bg-slate-200 dark:bg-slate-800" />
            ) : adStatus === 'done' ? (
              <VideoPlayer
                youtubeVideoId={video.youtubeVideoId}
                title={video.title}
                status={video.status}
              />
            ) : (
              <div className="aspect-video w-full bg-black" />
            )}
          </div>

          {/* באנר ממומן שקט מתחת לנגן — מוצג גם כשאין Pre-roll */}
          {adStatus === 'done' && companionAd && (
            <CompanionAdBanner
              key={`${videoId}-${companionAd._id}`}
              ad={companionAd}
              isGuest={isGuest}
            />
          )}

          {/* כותרת, כפתורי פעולה ופרטי ערוץ */}
          <section className="space-y-4 border-b border-slate-200/80 pb-5 dark:border-slate-800/70">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-2xl">
                {video.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <LikeDislikeButton
                  targetType="video"
                  targetId={activeVideoId}
                  videoId={activeVideoId}
                  initialLiked={initialLiked}
                  initialDisliked={initialDisliked}
                  initialCount={initialLikesCount}
                  initialDislikesCount={initialDislikesCount}
                  canViewDislikes={canViewDislikes}
                  onToggle={(nextState) => setReactionState(nextState)}
                />
                <FavoriteButton
                  videoId={activeVideoId}
                  isFavorite={isFavorite}
                  disabled={favoritesLoading}
                  onToggle={(nextFavorite) =>
                    setFavoriteStatus({
                      videoId: String(activeVideoId),
                      userId: currentUserId,
                      isFavorite: nextFavorite,
                    })
                  }
                />
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => setIsShareOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 active:scale-95 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:bg-[#273549]"
                  >
                    <svg
                      aria-hidden="true"
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <circle cx="18" cy="5" r="3" />
                      <circle cx="6" cy="12" r="3" />
                      <circle cx="18" cy="19" r="3" />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m8.6 13.5 6.8 4m0-11-6.8 4"
                      />
                    </svg>
                    {t('watch.share')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsReportOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-[#D81B45] active:scale-95 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:bg-[#D81B45]/20 dark:hover:text-rose-300"
                >
                  <span>🚫</span>
                  <span>דיווח</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-sm">
              {channelName &&
                (channelId ? (
                  <Link
                    to={`/channel/${channelId}`}
                    className="inline-flex items-center rounded-full bg-slate-100 px-4 py-1.5 font-semibold text-[#0F172A] transition hover:bg-slate-200 dark:bg-[#161F33] dark:text-white dark:hover:bg-[#1E293B]"
                  >
                    {channelName}
                  </Link>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-4 py-1.5 font-semibold text-[#0F172A] dark:bg-[#161F33] dark:text-white">
                    {channelName}
                  </span>
                ))}
              {categoryName && (
                <span className="inline-flex items-center rounded-full bg-[#D81B45]/10 px-3.5 py-1 text-xs font-semibold text-[#D81B45] dark:bg-[#D81B45]/20 dark:text-rose-300">
                  {categoryName}
                </span>
              )}
              {views !== null && (
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {views.toLocaleString(i18n.language === 'en' ? 'en-US' : 'he-IL')} {t('watch.views')}
                </span>
              )}
              {video.createdAt && (
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                  {timeAgo(video.createdAt, i18n.language)}
                </span>
              )}
            </div>

            {viewError && (
              <p className="text-sm font-medium text-red-600 dark:text-rose-400">
                {viewError}
              </p>
            )}
            {favoriteError && (
              <p className="text-sm font-medium text-red-600 dark:text-rose-400">
                {favoriteError}
              </p>
            )}
          </section>

          {/* תיאור הסרטון */}
          <div className="whitespace-pre-line rounded-2xl bg-slate-100/80 p-5 text-sm leading-relaxed text-slate-700 shadow-xs dark:bg-[#161F33] dark:text-slate-300">
            {video.description || t('watch.noDescription')}
          </div>

          {isShareOpen && (
            <ShareVideoModal
              videoId={activeVideoId}
              onClose={() => setIsShareOpen(false)}
            />
          )}

          {isReportOpen && (
            <ReportModal
              targetType="video"
              targetId={activeVideoId}
              targetName={video.title}
              onClose={() => setIsReportOpen(false)}
            />
          )}

          {/* תגובות */}
          {activeVideoId && <CommentSection videoId={activeVideoId} />}

          {/* פורום מתוזמן */}
          {activeVideoId && (
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 dark:bg-[#161F33] dark:ring-slate-800/60">
              <ScheduledForumSection videoId={activeVideoId} video={video} />
            </div>
          )}
        </div>

        {/* עמודת צד: סרטונים קשורים */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="sticky top-20">
            <RelatedVideosSidebar currentVideoId={activeVideoId} />
          </div>
        </aside>
      </div>
    </div>
  );
};

function WatchPageLoading() {
  return (
    <div dir="rtl" className="mx-auto w-full max-w-[1700px] animate-pulse pb-12">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8 xl:col-span-9">
          <div className="aspect-video rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-7 w-2/3 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="hidden space-y-3 lg:col-span-4 lg:block xl:col-span-3">
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

export default WatchPage;