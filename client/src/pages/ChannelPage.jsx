import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getChannelById } from '../services/channelService';
import LikeDislikeButton from '../components/LikeDislikeButton';
import FollowButton from '../components/FollowButton';
import EditChannelModal from '../components/channels/EditChannelModal';

export default function ChannelPage() {
  const { id } = useParams();
  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);

  useEffect(() => {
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
  }, [id]);

  const handleVideoReactionToggle = (videoId, { liked, disliked, likesCount }) => {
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

  if (loading) {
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
              onToggle={handleSubscriptionToggle}
            />
            <button
              onClick={() => setIsEditOpen(true)}
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 transition"
            >
              ערוך ערוץ
            </button>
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
                  <Link to={`/watch/${video._id}`} className="block">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="w-full aspect-video object-cover bg-slate-100"
                    />
                    <div className="p-4 pb-2">
                      <h3 className="font-semibold text-slate-900 line-clamp-2">{video.title}</h3>
                    </div>
                  </Link>

                  <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">{video.viewsCount} צפיות</span>
                    <LikeDislikeButton
                      targetType="video"
                      targetId={video._id}
                      initialLiked={Boolean(video.isLiked ?? video.liked)}
                      initialDisliked={Boolean(video.isDisliked ?? video.disliked)}
                      initialCount={video.likesCount ?? 0}
                      onToggle={(nextState) => handleVideoReactionToggle(video._id, nextState)}
                    />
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
        onChannelUpdated={(updatedChannel) => setChannel(updatedChannel)}
      />
    </div>
  );
}