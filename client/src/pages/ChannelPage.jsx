import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, Link } from 'react-router-dom';
import { getChannelById } from '../services/channelService';
import { updateVideo, deleteVideo } from '../services/videoService';
import FollowButton from '../components/social/FollowButton';
import VideoCard from '../components/video/VideoCard';
import EditChannelModal from '../components/channels/EditChannelModal';
import { useAuth } from '../hooks/useAuth';

export default function ChannelPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [expandedBio, setExpandedBio] = useState(false);

  // State ל  {i18n.language === 'en' ? 'Edit' : 'עריכה'} ומחיקה של סרטון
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
      alert(
        err.response?.data?.error?.message ||
          (i18n.language === 'en'
            ? 'Could not update the video'
            : 'שגיאה בעדכון הסרטון')
      );
    } finally {
      setVideoSaving(false);
    }
  };

  // מחיקת סרטון
  const handleDeleteVideo = async (videoId) => {
    if (!window.confirm(
      i18n.language === 'en'
        ? 'Are you sure you want to permanently delete this video?'
        : 'האם למחוק לצמיתות סרטון זה מהערוץ?'
    )) return;

    try {
      setDeletingVideoId(videoId);
      await deleteVideo(videoId);
      setVideos((prev) => prev.filter((v) => v._id !== videoId));
    } catch (err) {
      alert(err.response?.data?.error?.message || (
        i18n.language === 'en'
          ? 'Could not delete the video'
          : 'שגיאה במחיקת הסרטון'
      ));
    } finally {
      setDeletingVideoId(null);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 w-full rounded-2xl bg-stone-200/80 dark:bg-[#161F33] md:h-56" />
        <div className="flex items-center gap-6 px-2 py-4">
          <div className="h-28 w-28 shrink-0 rounded-full bg-stone-200/80 dark:bg-[#161F33] md:h-36 md:w-36" />
          <div className="flex-1 space-y-3">
            <div className="h-8 w-52 rounded-lg bg-stone-200/80 dark:bg-[#161F33]" />
            <div className="h-4 w-40 rounded-lg bg-stone-200/80 dark:bg-[#161F33]" />
            <div className="h-9 w-32 rounded-full bg-stone-200/80 dark:bg-[#161F33]" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white dark:border-slate-800/60 dark:bg-[#161F33]"
            >
              <div className="aspect-video w-full bg-stone-200/80 dark:bg-slate-800/70" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-3/4 rounded bg-stone-200/80 dark:bg-slate-800/70" />
                <div className="h-3 w-1/3 rounded bg-stone-200/80 dark:bg-slate-800/70" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !channel) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 rounded-2xl border border-stone-200/80 bg-white px-4 py-12 text-center shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
        <p className="text-lg font-semibold text-[#D81B45] dark:text-rose-400">
          {error || t('channel.notFound')}
        </p>
        <Link
          to="/"
          className="rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
        >
          {t('watch.backHome')}
        </Link>
      </div>
    );
  }

  const hasLongDescription = Boolean(channel.description && channel.description.length > 90);

  return (
    <div className="space-y-8 pb-10">
      {/* באנר הערוץ */}
      <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-200 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33] md:h-60">
        {channel.bannerUrl ? (
          <img
            src={channel.bannerUrl}
            alt={channel.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-l from-[#1E293B] via-[#2B1B29] to-[#D81B45]/80 dark:from-[#090D1A] dark:via-[#161F33] dark:to-[#D81B45]/45" />
        )}
      </div>

      {/* כותרת ופרטי הערוץ ללא מסגרת עוטפת */}
      <div className="flex flex-col items-start gap-5 px-1 sm:flex-row sm:items-center sm:gap-6 sm:px-2">
        <img
          src={channel.avatarUrl || 'https://placehold.co/160x160/161F33/ffffff?text=YN'}
          alt={channel.name}
          className="h-28 w-28 shrink-0 rounded-full bg-stone-200 object-cover ring-4 ring-white shadow-md dark:bg-[#161F33] dark:ring-[#0B1120] sm:h-36 sm:w-36 md:h-40 md:w-40"
        />

        <div className="min-w-0 flex-1 space-y-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white sm:text-4xl">
            {channel.name}
          </h1>

          {formattedHandle && (
            <p className="text-right text-sm font-medium text-[#64748B] dark:text-[#94A3B8]">
              <span dir="ltr" className="inline-block">
                @{formattedHandle}
              </span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-sm font-medium text-[#64748B] dark:text-[#94A3B8]">
            <span>            {channel.followersCount} {i18n.language === 'en' ? 'subscribers' : t('channel.subscribers')}</span>
            <span>•</span>
            <span>
              {videos.length}{' '}
              {i18n.language === 'en' ? 'videos' : 'סרטונים'}
            </span>
          </div>

          {channel.description && (
            <div className="max-w-2xl text-sm leading-relaxed text-[#475569] dark:text-slate-300">
              <p className={!expandedBio ? 'line-clamp-1' : 'whitespace-pre-line'}>
                {channel.description}
              </p>
              {hasLongDescription && (
                <button
                  type="button"
                  onClick={() => setExpandedBio((prev) => !prev)}
                  className="mt-1 text-xs font-semibold text-[#D81B45] hover:underline dark:text-rose-400"
                >
                  {expandedBio
                    ? (i18n.language === 'en' ? 'Show less' : 'הצג פחות')
                    : (i18n.language === 'en' ? '...more' : '...עוד')}
                </button>
              )}
            </div>
          )}

          {/* כפתורי פעולה של הערוץ */}
          <div id="channel-actions" className="flex flex-wrap items-center gap-3 pt-2">
            <FollowButton
              channelId={channel._id}
              initialIsSubscribed={Boolean(channel.isSubscribed)}
              isOwner={isChannelOwner}
              onToggle={handleSubscriptionToggle}
            />
            {isOwner && (
              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2 text-sm font-semibold text-[#0F172A] shadow-xs transition hover:border-[#D81B45]/40 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:hover:border-[#D81B45]/40 dark:hover:bg-[#1D2840]"
              >
                {t('common.edit')} {t('channel.title')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* גריד סרטוני הערוץ */}
      <section className="space-y-5">
        <div className="flex items-center justify-between border-b border-stone-200/80 pb-3 dark:border-slate-800/60">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D81B45]" />
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">{t('channel.content')}</h2>
          </div>
        </div>

        {videos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-[#64748B] shadow-sm dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8]">
            {t('channel.noVideos')}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {videos.map((video) => (
              <VideoCard
                key={video._id}
                video={video}
                variant="channel"
                onEdit={isOwner ? () => openEditVideoModal(video) : undefined}
                onDelete={
                  isOwner ? () => handleDeleteVideo(video._id) : undefined
                }
                isDeleting={deletingVideoId === video._id}
              />
            ))}
          </div>
        )}
      </section>

      {/* חלונית עריכת פרטי הערוץ */}
      <EditChannelModal
        key={`${channel._id}-${isEditOpen ? 'open' : 'closed'}`}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div
            dir={i18n.language === 'en' ? 'ltr' : 'rtl'}
            className="w-full max-w-lg rounded-2xl border border-stone-200/80 bg-white p-6 shadow-2xl dark:border-slate-800/80 dark:bg-[#161F33]"
          >
            <h3 className="mb-4 text-lg font-bold text-[#0F172A] dark:text-white">
              {i18n.language === 'en' ? 'Edit video details' : 'עריכת פרטי סרטון'}
            </h3>
            <form onSubmit={handleSaveVideoEdit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
                  {i18n.language === 'en' ? 'Video title' : 'כותרת הסרטון'}
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
                  {i18n.language === 'en' ? 'Description' : 'תיאור'}
                </label>
                <textarea
                  rows="3"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
                  {i18n.language === 'en' ? 'Tags (comma separated)' : 'תגיות (מופרדות בפסיק)'}
                </label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder={i18n.language === 'en'
                    ? 'Faith, weekly Torah, inspiration'
                    : 'אמונה, פרשת שבוע, חיזוק'}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
                  {i18n.language === 'en' ? 'Publication status' : 'סטטוס פרסום'}
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
                >
                  <option value="published" className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
                    {i18n.language === 'en' ? 'Published' : 'מפורסם (Published)'}
                  </option>
                  <option value="draft" className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
                    {i18n.language === 'en' ? 'Draft' : 'טיוטה (Draft)'}
                  </option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingVideo(null)}
                  className="rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-[#475569] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
                >
                  {i18n.language === 'en' ? 'Cancel' : 'ביטול'}
                </button>
                <button
                  type="submit"
                  disabled={videoSaving}
                  className="inline-flex items-center gap-2 rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {videoSaving
                    ? t('common.saving')
                    : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}