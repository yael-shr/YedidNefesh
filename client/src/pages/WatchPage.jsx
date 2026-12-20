import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import api from '../services/api';
import { getVideoById, recordVideoView } from '../services/videoService';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';
import { useAuth } from '../context/AuthContext';
import FavoriteButton from '../components/FavoriteButton';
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
          setFavoritesError(
            {
              videoId: String(videoId),
              userId,
              message: getFavoriteErrorMessage(
                err,
                'לא ניתן לטעון את מצב המועדפים'
              ),
            }
          );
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
      <main dir="rtl" className="max-w-6xl mx-auto p-4 sm:p-6">
        <div className="w-full aspect-video rounded-xl bg-gray-200 animate-pulse mb-4" />
        <div className="h-6 w-2/3 bg-gray-200 rounded animate-pulse mb-2" />
        <div className="h-4 w-1/3 bg-gray-200 rounded animate-pulse" />
      </main>
    );
  }

  if (!video) {
    return (
      <main dir="rtl" className="max-w-6xl mx-auto p-6 text-center">
        <h1 className="text-xl font-semibold text-gray-900 mb-2">
          {error || 'הסרטון לא נמצא'}
        </h1>
        <p className="text-sm text-gray-600">
          בדקי שהקישור תקין או שהסרטון זמין לצפייה.
        </p>
      </main>
    );
  }

  const activeVideoId = video?._id || videoId;
  const currentUserId = String(user?._id || '');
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
  const channelName = video.channelId?.name || video.channel?.name || '';
  const categoryName = video.categoryId?.name || video.category?.name || '';
  const views =
    typeof video.viewsCount === 'number'
      ? video.viewsCount
      : typeof video.views === 'number'
        ? video.views
        : null;

  return (
    <main dir="rtl" className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4">
      <VideoPlayer
        youtubeVideoId={video.youtubeVideoId}
        title={video.title}
        status={video.status}
      />

      <section className="space-y-2 border-b pb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {video.title}
          </h1>

          {activeVideoId && (
            <div className="flex flex-wrap items-start gap-2">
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
                  className="shrink-0 rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 transition"
                >
                  שתף
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
          {channelName && <span>ערוץ: {channelName}</span>}
          {categoryName && <span>קטגוריה: {categoryName}</span>}
          {views !== null && (
            <span>{views.toLocaleString('he-IL')} צפיות</span>
          )}
        </div>
        {viewError && <p className="text-sm text-red-600">{viewError}</p>}
        {currentFavoritesError && (
          <p role="alert" className="text-sm text-red-600">{currentFavoritesError}</p>
        )}
      </section>

      {video.description && (
        <section className="text-sm sm:text-base text-gray-800 whitespace-pre-line">
          {video.description}
        </section>
      )}

      {isShareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSendShare}
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-base font-bold text-gray-900">שיתוף סרטון למשתמש</h2>
              <button
                type="button"
                onClick={() => setIsShareOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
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
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              />
            </div>

            <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border border-gray-200 divide-y divide-gray-100">
              {loadingUsers ? (
                <p className="p-3 text-xs text-gray-500">טוען משתמשים...</p>
              ) : users.length === 0 ? (
                <p className="p-3 text-xs text-gray-500">לא נמצאו משתמשים</p>
              ) : (
                users.map((u) => {
                  const isSelected = String(selectedUserId) === String(u._id);
                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => setSelectedUserId(u._id)}
                      className={`flex w-full items-center justify-between px-3 py-2.5 text-right text-sm transition ${
                        isSelected
                          ? 'bg-gray-100 font-semibold text-gray-900'
                          : 'bg-white text-gray-800 hover:bg-gray-50'
                      }`}
                    >
                      <div>
                        <div>{u.displayName || u.username}</div>
                        {u.username && (
                          <div className="text-xs text-gray-400" dir="ltr">
                            @{u.username}
                          </div>
                        )}
                      </div>
                      {isSelected && <span className="text-xs font-bold text-red-600">✓ נבחר</span>}
                    </button>
                  );
                })
              )}
            </div>

            {shareError && (
              <p className="mt-3 text-xs font-medium text-red-600">{shareError}</p>
            )}
            {shareFeedback && (
              <p className="mt-3 text-xs font-semibold text-emerald-700">{shareFeedback}</p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsShareOpen(false)}
                className="rounded-full border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
              >
                סגור
              </button>
              <button
                type="submit"
                disabled={sendingShare || !selectedUserId}
                className="rounded-full bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50 transition"
              >
                {sendingShare ? 'שולח...' : 'SEND'}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeVideoId && <CommentSection videoId={activeVideoId} />}
      {activeVideoId && <ScheduledForumSection videoId={activeVideoId} video={video} />}
    </main>
  );
};

export default WatchPage;