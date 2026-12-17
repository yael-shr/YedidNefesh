import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getChannelById } from '../services/channelService';
import { updateVideo, deleteVideo } from '../services/videoService';
import LikeDislikeButton from '../components/LikeDislikeButton';
import FollowButton from '../components/FollowButton';
import EditChannelModal from '../components/channels/EditChannelModal';
import { useAuth } from '../context/AuthContext';

export default function ChannelPage() {
  const { id } = useParams();
  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);

  // State לעריכה ומחיקה של סרטון
  const [editingVideo, setEditingVideo] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editStatus, setEditStatus] = useState('published');
  const [videoSaving, setVideoSaving] = useState(false);
  const [deletingVideoId, setDeletingVideoId] = useState(null);

  const { user, loading: authLoading } = useAuth();
  const isAdmin = user?.roles?.includes('admin') || user?.role === 'admin';
  const ownerId = channel?.ownerId?._id || channel?.ownerId;
  const isChannelOwner = Boolean(user && ownerId && String(user._id) === String(ownerId));
  const isOwner = Boolean(isChannelOwner || (user && isAdmin));

  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;

    const fetchChannelData = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await getChannelById(id);
        if (isMounted) {
          setChannel(data.channel);
          setVideos(data.videos || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.error?.message || 'שגיאה בטעינת פרטי הערוץ');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchChannelData();
    return () => {
      isMounted = false;
    };
  }, [id, authLoading]);

  const handleVideoReactionToggle = (videoId, { liked, disliked, likesCount, dislikesCount }) => {
    setVideos((prev) =>
      prev.map((video) =>
        video._id === videoId
          ? {
              ...video,
              isLiked: liked,
              liked,
              isDisliked: disliked,
              disliked,
              likesCount,
              ...(typeof dislikesCount === 'number' ? { dislikesCount } : {}),
            }
          : video
      )
    );
  };

  const handleSubscriptionToggle = ({ isSubscribed, followersCount }) => {
    setChannel((prev) =>
      prev
        ? {
            ...prev,
            isSubscribed,
            followersCount,
          }
        : prev
    );
  };

  // פתיחת מודאל עריכת סרטון
  const openEditVideoModal = (video) => {
    setEditingVideo(video);
    setEditTitle(video.title || '');
    setEditDescription(video.description || '');
    setEditTags(Array.isArray(video.tags) ? video.tags.join(', ') : '');
    setEditStatus(video.status || 'published');
  };

  // שמירת עדכון סרטון
  const handleSaveVideoEdit = async (e) => {
    e.preventDefault();
    if (!editingVideo) return;

    try {
      setVideoSaving(true);
      const parsedTags = editTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await updateVideo(editingVideo._id, {
        title: editTitle,
        description: editDescription,
        tags: parsedTags,
        status: editStatus,
      });

      const updated = res?.video || res;
      setVideos((prev) =>
        prev.map((v) => (v._id === editingVideo._id ? { ...v, ...updated } : v))
      );
      setEditingVideo(null);
    } catch (err) {
      alert(err.response?.data?.error?.message || 'שגיאה בעדכון הסרטון');
    } finally {
      setVideoSaving(false);
    }
  };

  // מחיקת סרטון
  const handleDeleteVideo = async (videoId) => {
    if (!window.confirm('האם למחוק לצמיתות סרטון זה מהערוץ?')) return;

    try {
      setDeletingVideoId(videoId);
      await deleteVideo(videoId);
      setVideos((prev) => prev.filter((v) => v._id !== videoId));
    } catch (err) {
      alert(err.response?.data?.error?.message || 'שגיאה במחיקת הסרטון');
    } finally {
      setDeletingVideoId(null);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 w-full rounded-2xl bg-slate-200 dark:bg-slate-800 md:h-56" />
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-full bg-slate-200 dark:bg-slate-800 md:h-24 md:w-24" />
            <div className="flex-1 space-y-2.5">
              <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-video w-full bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !channel) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-lg font-semibold text-red-600 dark:text-red-400">
          {error || 'הערוץ לא נמצא'}
        </p>
        <Link
          to="/"
          className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
        >
          חזרה לדף הבית
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      {/* באנר הערוץ */}
      <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-slate-800 shadow-sm md:h-60">
        {channel.bannerUrl ? (
          <img
            src={channel.bannerUrl}
            alt={channel.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-l from-slate-900 via-slate-800 to-sky-900" />
        )}
      </div>

      {/* כותרת ופרטי הערוץ */}
      <div className="relative z-10 -mt-14 px-2 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm backdrop-blur-sm transition-colors dark:border-slate-800 dark:bg-slate-900/95 md:flex-row md:items-center">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <img
              src={channel.avatarUrl || 'https://placehold.co/96x96/1e293b/ffffff?text=YN'}
              alt={channel.name}
              className="h-20 w-20 rounded-full border-4 border-white bg-slate-200 object-cover shadow-md dark:border-slate-900 dark:bg-slate-800 md:h-24 md:w-24"
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {channel.name}
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {channel.followersCount} עוקבים • {videos.length} שיעורים והרצאות
              </p>
              {channel.description && (
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {channel.description}
                </p>
              )}
            </div>
          </div>

          {/* כפתורי פעולה של הערוץ */}
          <div id="channel-actions" className="flex flex-wrap items-center gap-3 self-end md:self-center">
            <FollowButton
              channelId={channel._id}
              initialIsSubscribed={Boolean(channel.isSubscribed)}
              initialFollowersCount={channel.followersCount ?? 0}
              isOwner={isChannelOwner}
              onToggle={handleSubscriptionToggle}
            />
            {isOwner && (
              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                className="rounded-full border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                ערוך ערוץ
              </button>
            )}
          </div>
        </div>
      </div>

      {/* גריד סרטוני הערוץ */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">תכני הערוץ</h2>
          <span className="rounded-full bg-slate-200/70 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {videos.length} סרטונים
          </span>
        </div>

        {videos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            טרם פורסמו סרטונים בערוץ זה.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <article
                key={video._id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <Link to={`/watch/${video._id}`} className="block">
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    {video.status === 'draft' && (
                      <span className="absolute right-2.5 top-2.5 rounded-full bg-amber-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow">
                        טיוטה
                      </span>
                    )}
                  </div>
                  <div className="p-4 pb-2">
                    <h3 className="line-clamp-2 font-semibold leading-snug text-slate-900 transition group-hover:text-sky-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                      {video.title}
                    </h3>
                  </div>
                </Link>

                <div>
                  <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {video.viewsCount} צפיות
                    </span>
                    <LikeDislikeButton
                      targetType="video"
                      targetId={video._id}
                      initialLiked={Boolean(video.isLiked ?? video.liked)}
                      initialDisliked={Boolean(video.isDisliked ?? video.disliked)}
                      initialCount={video.likesCount ?? 0}
                      initialDislikesCount={video.dislikesCount ?? 0}
                      canViewDislikes={isOwner}
                      onToggle={(nextState) => handleVideoReactionToggle(video._id, nextState)}
                    />
                  </div>

                  {/* כפתורי ניהול סרטון לבעל הערוץ */}
                  {isOwner && (
                    <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                      <button
                        type="button"
                        onClick={() => openEditVideoModal(video)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        עריכה
                      </button>
                      <button
                        type="button"
                        disabled={deletingVideoId === video._id}
                        onClick={() => handleDeleteVideo(video._id)}
                        className="rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/50"
                      >
                        {deletingVideoId === video._id ? 'מוחק...' : 'מחיקה'}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* חלונית עריכת פרטי הערוץ */}
      <EditChannelModal
        channel={channel}
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onChannelUpdated={(updatedChannel) =>
          setChannel((prev) => ({
            ...prev,
            ...updatedChannel,
            followersCount: prev?.followersCount ?? updatedChannel.followersCount,
            isSubscribed: prev?.isSubscribed ?? false,
          }))
        }
      />

      {/* חלונית עריכת פרטי סרטון */}
      {editingVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
              עריכת פרטי סרטון
            </h3>
            <form onSubmit={handleSaveVideoEdit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  כותרת הסרטון
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  תיאור
                </label>
                <textarea
                  rows="3"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  תגיות (מופרדות בפסיק)
                </label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="אמונה, פרשת שבוע, חיזוק"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  סטטוס פרסום
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="published">מפורסם (Published)</option>
                  <option value="draft">טיוטה (Draft)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingVideo(null)}
                  className="rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={videoSaving}
                  className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50 dark:bg-sky-600 dark:hover:bg-sky-700"
                >
                  {videoSaving ? 'שומר...' : 'שמור שינויים'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}