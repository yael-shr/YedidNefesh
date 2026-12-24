import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import api from '../services/api';
import { getVideoById, recordVideoView } from '../services/videoService';
import { getReactionState } from '../services/reactionService';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';
import { useAuth } from '../context/AuthContext';
import FavoriteButton from '../components/FavoriteButton';
import LikeDislikeButton from '../components/LikeDislikeButton';
import VideoPlayer from '../components/VideoPlayer';
import CommentSection from '../components/CommentSection';
import ScheduledForumSection from '../components/ScheduledForumSection';

const WatchPage = () => {
  const { videoId } = useParams();
  const location = useLocation();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [video, setVideo] = useState(location.state?.video || null);
  const [loading, setLoading] = useState(!location.state?.video);
  const [error, setError] = useState('');
  const [viewError, setViewError] = useState('');
  const [reactionState, setReactionState] = useState(null);
  const [favoriteStatus, setFavoriteStatus] = useState({
    videoId: '',
    userId: '',
    isFavorite: false,
  });
  const [favoritesError, setFavoritesError] = useState(null);

  // מצב חלון השיתוף הישיר למשתמש
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [sendingShare, setSendingShare] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [shareError, setShareError] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadVideo = async () => {
      if (!videoId) {
        setLoading(false);
        setError('מזהה סרטון חסר');
        return;
      }

      if (!location.state?.video) {
        setLoading(true);
      }
      setError('');
      setViewError('');

      try {
        const videoData = await getVideoById(videoId);
        const resolvedVideo = videoData?.video ?? videoData ?? null;

        if (!resolvedVideo || (!resolvedVideo._id && !resolvedVideo.youtubeVideoId)) {
          throw new Error('הסרטון לא נמצא');
        }

        if (isActive) {
          setVideo(resolvedVideo);
        }

        try {
          const viewResult = await recordVideoView(videoId);
          if (isActive && viewResult?.counted) {
            setVideo((currentVideo) =>
              currentVideo
                ? { ...currentVideo, viewsCount: viewResult.viewsCount }
                : currentVideo
            );
          }
        } catch (viewErr) {
          if (isActive) {
            setViewError(
              viewErr?.response?.data?.error?.message ||
                viewErr?.message ||
                'לא ניתן לעדכן את היסטוריית הצפייה'
            );
          }
        }
      } catch (err) {
        if (isActive) {
          if (!location.state?.video) {
            setVideo(null);
          }
          setError(
            err?.response?.data?.message ||
              err?.response?.data?.error?.message ||
              err?.message ||
              'לא ניתן לטעון את הסרטון'
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadVideo();

    return () => {
      isActive = false;
    };
  }, [videoId, location.state?.video]);

  useEffect(() => {
    const activeId = video?._id || videoId;
    if (authLoading || !isAuthenticated || !user?._id || !activeId) {
      setReactionState(null);
      return undefined;
    }

    let isActive = true;

    const loadReaction = async () => {
      try {
        const state = await getReactionState({
          targetType: 'video',
          targetId: activeId,
          videoId: activeId,
        });
        if (isActive && state) {
          setReactionState(state);
        }
      } catch {
        if (isActive) {
          setReactionState(null);
        }
      }
    };

    loadReaction();
    return () => {
      isActive = false;
    };
  }, [authLoading, isAuthenticated, user?._id, video?._id, videoId]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user?._id || !videoId) {
      return undefined;
    }

    let isActive = true;
    const userId = String(user._id);

    const loadFavoriteStatus = async () => {
      try {
        const favorites = await getFavorites();
        if (isActive) {
          setFavoriteStatus({
            videoId: String(videoId),
            userId,
            isFavorite: favorites.some(
              (entry) => String(entry.video?._id) === String(videoId)
            ),
          });
          setFavoritesError(null);
        }
      } catch (err) {
        if (isActive) {
          setFavoritesError({
            videoId: String(videoId),
            userId,
            message: getFavoriteErrorMessage(
              err,
              'לא ניתן לטעון את מצב המועדפים'
            ),
          });
          setFavoriteStatus({ videoId: String(videoId), userId, isFavorite: false });
        }
      }
    };

    loadFavoriteStatus();
    return () => {
      isActive = false;
    };
  }, [authLoading, isAuthenticated, user?._id, videoId]);

  const fetchRecipients = async (q = '') => {
    try {
      setLoadingUsers(true);
      setShareError('');
      const res = await api.get('/share/users', { params: { q } });
      const list = res.data?.data?.users ?? [];
      setUsers(Array.isArray(list) ? list : []);
    } catch (err) {
      setShareError(err.response?.data?.error?.message || 'שגיאה בטעינת המשתמשים');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleOpenShareModal = () => {
    setShareFeedback('');
    setShareError('');
    setSelectedUserId('');
    setSearchQuery('');
    setIsShareOpen(true);
    fetchRecipients('');
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    fetchRecipients(val);
  };

  const handleSendShare = async (e) => {
    e.preventDefault();
    if (!selectedUserId) {
      setShareError('יש לבחור משתמש לשיתוף');
      return;
    }

    const activeVideoId = video?._id || videoId;

    try {
      setSendingShare(true);
      setShareError('');
      setShareFeedback('');
      await api.post('/share/video', {
        videoId: activeVideoId,
        recipientId: selectedUserId,
      });
      setShareFeedback('ההתראה נשלחה למשתמש בהצלחה!');
      setSelectedUserId('');
    } catch (err) {
      setShareError(err.response?.data?.error?.message || 'שגיאה בשליחת השיתוף');
    } finally {
      setSendingShare(false);
    }
  };

  if (loading && !video) {
    return (
      <div className="mx-auto w-full max-w-[1700px] animate-pulse pb-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8 xl:col-span-9">
            <div className="aspect-video w-full rounded-2xl bg-stone-200/80 dark:bg-[#161F33]" />
            <div className="h-7 w-2/3 rounded-lg bg-stone-200/80 dark:bg-[#161F33]" />
            <div className="flex gap-3">
              <div className="h-5 w-28 rounded-full bg-stone-200/80 dark:bg-[#161F33]" />
              <div className="h-5 w-24 rounded-full bg-stone-200/80 dark:bg-[#161F33]" />
            </div>
            <div className="h-24 w-full rounded-2xl bg-stone-200/80 dark:bg-[#161F33]" />
          </div>
          <div className="hidden space-y-3 lg:col-span-4 lg:block xl:col-span-3">
            <div className="h-48 w-full rounded-2xl bg-stone-200/80 dark:bg-[#161F33]" />
            <div className="h-32 w-full rounded-2xl bg-stone-200/80 dark:bg-[#161F33]" />
          </div>
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200/80 bg-white p-8 text-center shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
        <h1 className="text-xl font-bold text-[#0F172A] dark:text-white">
          {error || 'הסרטון לא נמצא'}
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
          בדקי שהקישור תקין או שהסרטון זמין לצפייה.
        </p>
        <Link
          to="/"
          className="mt-2 rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
        >
          חזרה לדף הבית
        </Link>
      </div>
    );
  }

  const activeVideoId = video?._id || videoId;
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
  const isChannelOwner = Boolean(
    currentUserId && rawOwnerId && String(rawOwnerId) === currentUserId
  );
  const canViewDislikes = Boolean(isChannelOwner || isAdmin);

  const isCurrentVideoFavorite =
    isAuthenticated &&
    favoriteStatus.videoId === String(activeVideoId) &&
    favoriteStatus.userId === currentUserId &&
    favoriteStatus.isFavorite;
  const favoritesLoading =
    isAuthenticated &&
    (favoriteStatus.videoId !== String(activeVideoId) ||
      favoriteStatus.userId !== currentUserId);
  const currentFavoritesError =
    favoritesError?.videoId === String(activeVideoId) &&
    favoritesError?.userId === currentUserId
      ? favoritesError.message
      : '';
  const channelId =
    video.channelId?._id ||
    video.channel?._id ||
    (typeof video.channelId === 'string' ? video.channelId : null);
  const channelName = video.channelId?.name || video.channel?.name || '';
  const categoryName = video.categoryId?.name || video.category?.name || '';
  const views =
    typeof video.viewsCount === 'number'
      ? video.viewsCount
      : typeof video.views === 'number'
        ? video.views
        : null;
  const initialLikesCount =
    typeof reactionState?.likesCount === 'number'
      ? reactionState.likesCount
      : typeof video.likesCount === 'number'
        ? video.likesCount
        : typeof video.likes === 'number'
          ? video.likes
          : 0;
  const initialDislikesCount =
    typeof reactionState?.dislikesCount === 'number'
      ? reactionState.dislikesCount
      : typeof video.dislikesCount === 'number'
        ? video.dislikesCount
        : typeof video.dislikes === 'number'
          ? video.dislikes
          : 0;
  const initialLiked = reactionState
    ? Boolean(reactionState.liked)
    : Boolean(video.userReaction === 'like' || video.isLiked || video.liked);
  const initialDisliked = reactionState
    ? Boolean(reactionState.disliked)
    : Boolean(
        video.userReaction === 'dislike' || video.isDisliked || video.disliked
      );

  return (
    <div className="mx-auto w-full max-w-[1700px] pb-12">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* עמודה ראשית: נגן הסרטון וכל הרכיבים שמתחתיו */}
        <div className="space-y-6 lg:col-span-8 xl:col-span-9">
          {/* נגן הסרטון */}
          <div className="overflow-hidden rounded-2xl bg-black shadow-md shadow-black/15 ring-1 ring-stone-200/80 dark:shadow-black/40 dark:ring-slate-800/80">
            <VideoPlayer
              youtubeVideoId={video.youtubeVideoId}
              title={video.title}
              status={video.status}
            />
          </div>

      {/* כותרת, מטא-דאטה, תגובות וכפתור שיתוף */}
      <section className="space-y-3 border-b border-stone-200/80 pb-5 dark:border-slate-800/60">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="text-xl font-bold leading-snug text-[#0F172A] dark:text-white sm:text-2xl">
            {video.title}
          </h1>

          {activeVideoId && (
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
                isFavorite={isCurrentVideoFavorite}
                disabled={favoritesLoading}
                onToggle={(isFavorite) =>
                  setFavoriteStatus({
                    videoId: String(activeVideoId),
                    userId: currentUserId,
                    isFavorite,
                  })
                }
              />
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleOpenShareModal}
                  className="inline-flex items-center gap-2 rounded-full border border-stone-200/80 bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] shadow-xs transition hover:border-[#D81B45]/30 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:hover:border-[#D81B45]/40 dark:hover:bg-[#1D2840]"
                >
                  <svg className="h-4 w-4 text-[#D81B45]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                    />
                  </svg>
                  שתף
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#475569] dark:text-[#94A3B8]">
          {channelName &&
            (channelId ? (
              <Link
                to={`/channel/${channelId}`}
                className="rounded-full border border-stone-200/80 bg-white px-3.5 py-1 font-semibold text-[#0F172A] shadow-xs transition hover:border-[#D81B45]/40 hover:text-[#D81B45] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-white dark:hover:border-[#D81B45]/40 dark:hover:text-rose-400"
              >
                {channelName}
              </Link>
            ) : (
              <span className="rounded-full border border-stone-200/80 bg-white px-3.5 py-1 font-semibold text-[#0F172A] dark:border-slate-800/80 dark:bg-[#161F33] dark:text-white">
                {channelName}
              </span>
            ))}

          {categoryName && (
            <span className="rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
              {categoryName}
            </span>
          )}

          {views !== null && (
            <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] sm:text-sm">
              {views.toLocaleString('he-IL')} צפיות
            </span>
          )}
        </div>
        {viewError && <p className="text-sm text-red-600 dark:text-rose-400">{viewError}</p>}
        {currentFavoritesError && (
          <p role="alert" className="text-sm text-red-600 dark:text-rose-400">{currentFavoritesError}</p>
        )}
      </section>

      {/* תיאור הסרטון */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-5 text-sm leading-relaxed text-[#475569] shadow-sm whitespace-pre-line dark:border-slate-800/60 dark:bg-[#161F33] dark:text-slate-200">
        {video.description ? (
          <p className="whitespace-pre-line text-sm leading-relaxed text-[#0F172A]/90 dark:text-slate-200">
            {video.description}
          </p>
        ) : (
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            אין תיאור לסרטון זה.
          </p>
        )}
      </div>

      {/* חלון שיתוף סרטון למשתמש */}
      {isShareOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSendShare}
            className="w-full max-w-md rounded-2xl border border-stone-200/80 bg-white p-5 shadow-2xl transition-colors dark:border-slate-800/80 dark:bg-[#161F33]"
          >
            <div className="flex items-center justify-between border-b border-stone-200/80 pb-3 dark:border-slate-800/60">
              <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                שיתוף סרטון למשתמש
              </h2>
              <button
                type="button"
                onClick={() => setIsShareOpen(false)}
                aria-label="סגור"
                className="flex h-8 w-8 items-center justify-center rounded-full text-sm text-[#64748B] transition hover:bg-stone-100 hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="mt-4">
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="חיפוש לפי שם משתמש או תצוגה..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
              />
            </div>

            <div className="mt-3 max-h-56 divide-y divide-stone-200/70 overflow-y-auto rounded-xl border border-stone-200/80 dark:divide-slate-800/60 dark:border-slate-800/80">
              {loadingUsers ? (
                <p className="p-3 text-xs text-[#64748B] dark:text-[#94A3B8]">טוען משתמשים...</p>
              ) : users.length === 0 ? (
                <p className="p-3 text-xs text-[#64748B] dark:text-[#94A3B8]">לא נמצאו משתמשים</p>
              ) : (
                users.map((u) => {
                  const isSelected = String(selectedUserId) === String(u._id);
                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => setSelectedUserId(u._id)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-right text-sm transition ${
                        isSelected
                          ? 'bg-[#D81B45]/10 font-semibold text-[#D81B45] dark:bg-[#D81B45]/15 dark:text-rose-300'
                          : 'bg-white text-[#0F172A] hover:bg-stone-50 dark:bg-[#0F1629] dark:text-slate-200 dark:hover:bg-[#1D2840]'
                      }`}
                    >
                      <div>
                        <div>{u.displayName || u.username}</div>
                        {u.username && (
                          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]" dir="ltr">
                            @{u.username}
                          </div>
                        )}
                      </div>
                      {isSelected && (
                        <span className="text-xs font-bold text-[#D81B45] dark:text-rose-400">
                          ✓ נבחר
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {shareError && (
              <p className="mt-3 text-xs font-medium text-red-600 dark:text-rose-400">
                {shareError}
              </p>
            )}
            {shareFeedback && (
              <p className="mt-3 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {shareFeedback}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2 border-t border-stone-200/80 pt-3 dark:border-slate-800/60">
              <button
                type="button"
                onClick={() => setIsShareOpen(false)}
                className="rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-[#475569] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
              >
                סגור
              </button>
              <button
                type="submit"
                disabled={sendingShare || !selectedUserId}
                className="rounded-full bg-[#D81B45] px-5 py-2 text-xs font-bold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-50"
              >
                {sendingShare ? 'שולח...' : 'שלח'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* אזור התגובות */}
      {activeVideoId && (
        <CommentSection videoId={activeVideoId} />
      )}

      {/* אזור הפורום המתוזמן */}
      {activeVideoId && (
        <div className="rounded-2xl border border-[#D81B45]/25 bg-white p-5 shadow-sm shadow-[#D81B45]/5 transition-colors dark:border-[#D81B45]/30 dark:bg-[#161F33] dark:shadow-[0_0_24px_-10px_rgba(216,27,69,0.28)] sm:p-6">
          <ScheduledForumSection videoId={activeVideoId} video={video} />
        </div>
      )}
        </div>

        {/* עמודת סרטונים נוספים בצד */}
        <aside className="space-y-4 lg:col-span-4 xl:col-span-3">
          <div className="sticky top-20 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
            <div className="flex items-center justify-between border-b border-stone-200/80 pb-3 dark:border-slate-800/60">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A] dark:text-white">
                <span>🎬</span>
                <span>סרטונים נוספים</span>
              </h2>
              <span className="rounded-full bg-[#D81B45]/10 px-2.5 py-0.5 text-xs font-semibold text-[#D81B45] dark:bg-[#D81B45]/20 dark:text-rose-300">
                מומלצים
              </span>
            </div>
            <div className="mt-4 flex flex-col items-center justify-center py-8 text-center">
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 dark:bg-[#0F1629]">
                <svg className="h-6 w-6 text-[#D81B45]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200">
                סרטוני חיזוק מומלצים
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                סרטונים נוספים יוצגו כאן בהתאם לקטגוריה ולנושאי הצפייה
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default WatchPage;