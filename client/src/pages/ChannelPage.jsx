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
  const [expandedBio, setExpandedBio] = useState(false);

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
  const ownerUsername =
  typeof channel?.ownerId === 'object' ? channel.ownerId?.username : null;
const fallbackCurrentUserUsername =
  isChannelOwner && user?.username ? user.username : null;

const rawHandle =
  channel?.handle ||
  channel?.slug ||
  ownerUsername ||
  fallbackCurrentUserUsername ||
  '';

const formattedHandle = String(rawHandle).trim().replace(/^@+/, ''); 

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
        <div className="flex items-center gap-6 px-2 py-4">
          <div className="h-28 w-28 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800 md:h-36 md:w-36" />
          <div className="flex-1 space-y-3">
            <div className="h-8 w-52 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-9 w-32 rounded-full bg-slate-200 dark:bg-slate-800" />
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

  const handleText = channel.handle || channel.slug || channel.username;
  const hasLongDescription = Boolean(channel.description && channel.description.length > 90);

  return (
    <div className="space-y-8 pb-10">
      {/* באנר הערוץ */}
      <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-slate-900 shadow-sm md:h-56">
        {channel.bannerUrl ? (
          <img
            src={channel.bannerUrl}
            alt={channel.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-l from-slate-950 via-slate-900 to-slate-800" />
        )}
      </div>

      {/* כותרת ופרטי הערוץ ללא מסגרת עוטפת */}
      <div className="flex flex-col items-start gap-5 px-1 sm:flex-row sm:items-center sm:gap-6 sm:px-2">
        <img
          src={channel.avatarUrl || 'https://placehold.co/160x160/111827/ffffff?text=YN'}
          alt={channel.name}
          className="h-28 w-28 shrink-0 rounded-full bg-slate-200 object-cover dark:bg-slate-800 sm:h-36 sm:w-36 md:h-40 md:w-40"
        />


          <div className="min-w-0 flex-1 space-y-1.5">
           <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
             {channel.name}
           </h1>
          
          {formattedHandle && (
            <p className="text-right text-sm font-medium text-slate-500 dark:text-slate-400">
              <span dir="ltr" className="inline-block">
                @{formattedHandle}
              </span>
            </p>
          )}
           
          
           <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-sm text-slate-500 dark:text-slate-400">
             <span>{channel.followersCount} עוקבים</span>
             <span>•</span>
             <span>{videos.length} סרטונים</span>
           </div>

          {channel.description && (
            <div className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <p className={!expandedBio ? 'line-clamp-1' : 'whitespace-pre-line'}>
                {channel.description}
              </p>
              {hasLongDescription && (
                <button
                  type="button"
                  onClick={() => setExpandedBio((prev) => !prev)}
                  className="mt-1 text-xs font-semibold text-slate-700 hover:underline dark:text-slate-300"
                >
                  {expandedBio ? 'הצג פחות' : '...עוד'}
                </button>
              )}
            </div>
          )}

          {/* כפתורי פעולה של הערוץ */}
          <div id="channel-actions" className="flex flex-wrap items-center gap-3 pt-2">
            <FollowButton
              channelId={channel._id}
              initialIsSubscribed={Boolean(channel.isSubscribed)}
              // initialFollowersCount={channel.followersCount ?? 0}
              isOwner={isChannelOwner}
              onToggle={handleSubscriptionToggle}
            />
            {isOwner && (
              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-300 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
              >
                ערוך ערוץ
              </button>
            )}
          </div>
        </div>
      </div>

      {/* גריד סרטוני הערוץ */}
      <section className="space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">תכני הערוץ</h2>
          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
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
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <Link to={`/watch/${video._id}`} className="block">
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    {video.status === 'draft' && (
                      <span className="absolute right-2.5 top-2.5 rounded-full border border-slate-300 bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-slate-900 shadow-xs">
                        טיוטה
                      </span>
                    )}
                  </div>
                  <div className="p-4 pb-2">
                    <h3 className="line-clamp-2 font-semibold leading-snug text-slate-900 transition group-hover:text-slate-700 dark:text-slate-100 dark:group-hover:text-white">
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
                    <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/90 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                      <button
                        type="button"
                        onClick={() => openEditVideoModal(video)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-800 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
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
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 outline-none transition focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-slate-400 dark:focus:bg-slate-800"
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
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 outline-none transition focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-slate-400 dark:focus:bg-slate-800"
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
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500 dark:focus:border-slate-400 dark:focus:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  סטטוס פרסום
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 outline-none transition focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-slate-400 dark:focus:bg-slate-800"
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
className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-300 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"                >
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