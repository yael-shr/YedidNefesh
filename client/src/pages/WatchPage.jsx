import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getVideoById } from '../services/videoService';
import VideoPlayer from '../components/VideoPlayer';

const WatchPage = () => {
  const { id } = useParams();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadVideo = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await getVideoById(id);
        if (isActive) {
          setVideo(data);
        }
      } catch (err) {
        if (isActive) {
          setVideo(null);
          setError(err?.message || 'לא ניתן לטעון את הסרטון');
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    if (id) {
      loadVideo();
    }

    return () => {
      isActive = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main dir="rtl" className="max-w-6xl mx-auto p-4 sm:p-6">
        <div className="w-full aspect-video rounded-xl bg-gray-200 animate-pulse mb-4" />
        <div className="h-6 w-2/3 bg-gray-200 rounded animate-pulse" />
      </main>
    );
  }

  if (error || !video) {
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

  return (
    <main dir="rtl" className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4">
      <VideoPlayer
        youtubeVideoId={video.youtubeVideoId}
        title={video.title}
        status={video.status}
      />

      <section className="space-y-2 border-b pb-4">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          {video.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
          {video.channelId?.name && <span>ערוץ: {video.channelId.name}</span>}
          {video.categoryId?.name && <span>קטגוריה: {video.categoryId.name}</span>}
          {typeof video.viewsCount === 'number' && (
            <span>{video.viewsCount.toLocaleString()} צפיות</span>
          )}
        </div>
      </section>

      {video.description && (
        <section className="text-sm sm:text-base text-gray-800 whitespace-pre-line">
          {video.description}
        </section>
      )}
    </main>
  );
};

export default WatchPage;