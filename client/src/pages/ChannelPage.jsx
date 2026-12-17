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
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-600 text-lg font-medium">טוען פרטי ערוץ...</p>
      </div>
    );
  }

  if (error || !channel) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-red-600 text-lg font-semibold">{error || 'הערוץ לא נמצא'}</p>
        <Link to="/" className="px-4 py-2 rounded-lg bg-slate-800 text-white hover:bg-slate-700 transition">
          חזרה לדף הבית
        </Link>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900">
      {/* באנר הערוץ */}
      <div className="w-full h-44 md:h-60 bg-slate-800 overflow-hidden">
        {channel.bannerUrl ? (
          <img src={channel.bannerUrl} alt={channel.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-l from-slate-800 via-slate-700 to-sky-900" />
        )}
      </div>

      {/* כותרת ופרטי הערוץ */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-12 relative z-10">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={channel.avatarUrl || 'https://placehold.co/96x96/1e293b/ffffff?text=YN'}
              alt={channel.name}
              className="w-20 h-20 md:w-24 md:h-24 rounded-full object-cover border-4 border-white shadow bg-slate-200"
            />
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{channel.name}</h1>
              <p className="text-sm text-slate-500 mt-1">
                {channel.followersCount} עוקבים • {videos.length} שיעורים והרצאות
              </p>
              {channel.description && (
                <p className="text-slate-600 text-sm mt-2 max-w-2xl leading-relaxed">{channel.description}</p>
              )}
            </div>
          </div>

          {/* כפתורי פעולה של הערוץ */}
          <div id="channel-actions" className="flex items-center gap-3 self-end md:self-center">
            <FollowButton
              channelId={channel._id}
              initialIsSubscribed={Boolean(channel.isSubscribed)}
              initialFollowersCount={channel.followersCount ?? 0}
              isOwner={isChannelOwner}
              onToggle={handleSubscriptionToggle}
            />
            {isOwner && (
              <button
                onClick={() => setIsEditOpen(true)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 transition"
              >
                ערוך ערוץ
              </button>
            )}
          </div>
        </div>

        {/* גריד סרטוני הערוץ */}
        <section className="mt-8 pb-12">
          <h2 className="text-xl font-bold text-slate-800 mb-4">תכני הערוץ</h2>

          {videos.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500">
              טרם פורסמו סרטונים בערוץ זה.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {videos.map((video) => (
                <article
                  key={video._id}
                  className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-200 hover:shadow-md transition flex flex-col justify-between"
                >
                  <Link to={`/watch/${video._id}`} className="block relative">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="w-full aspect-video object-cover bg-slate-100"
                    />
                    {video.status === 'draft' && (
                      <span className="absolute top-2 right-2 bg-amber-600 text-white text-xs font-semibold px-2.5 py-0.5 rounded-full shadow">
                        טיוטה
                      </span>
                    )}
                    <div className="p-4 pb-2">
                      <h3 className="font-semibold text-slate-900 line-clamp-2">{video.title}</h3>
                    </div>
                  </Link>

                  <div>
                    <div className="px-4 pb-3 pt-2 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">{video.viewsCount} צפיות</span>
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
                      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditVideoModal(video)}
                          className="px-3 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition"
                        >
                          עריכה
                        </button>
                        <button
                          type="button"
                          disabled={deletingVideoId === video._id}
                          onClick={() => handleDeleteVideo(video._id)}
                          className="px-3 py-1 text-xs font-medium text-red-600 bg-white border border-red-200 rounded-md hover:bg-red-50 transition disabled:opacity-50"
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
      </div>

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
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-4">עריכת פרטי סרטון</h3>
            <form onSubmit={handleSaveVideoEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">כותרת הסרטון</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">תיאור</label>
                <textarea
                  rows="3"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  תגיות (מופרדות בפסיק)
                </label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="אמונה, פרשת שבוע, חיזוק"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">סטטוס פרסום</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-800 outline-none bg-white"
                >
                  <option value="published">מפורסם (Published)</option>
                  <option value="draft">טיוטה (Draft)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingVideo(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={videoSaving}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-800 rounded-lg hover:bg-slate-700 transition disabled:opacity-50"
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