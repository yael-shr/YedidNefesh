import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import api from '../services/api';
import CommentSection from '../components/CommentSection';

export default function WatchPage() {
  const { videoId } = useParams();
  const location = useLocation();
  const [video, setVideo] = useState(location.state?.video || null);
  const [loading, setLoading] = useState(!location.state?.video);

  useEffect(() => {
    let isMounted = true;

    async function loadVideo() {
      if (!videoId) return;
      try {
        setLoading(true);
        const res = await api.get(`/videos/${videoId}`);
        const found = res.data?.data?.video ?? res.data?.video ?? res.data?.data ?? null;
        if (isMounted && found) {
          setVideo(found);
        }
      } catch {
        // אם אין endpoint ייעודי לסרטון בודד או שהוא לא נטען, עדיין נציג את התגובות לפי videoId
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadVideo();
    return () => {
      isMounted = false;
    };
  }, [videoId]);

  const activeVideoId = video?._id || videoId;

  return (
    <div dir="rtl" className="mx-auto max-w-4xl px-4 py-6">
      {video?.youtubeVideoId && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-black aspect-video">
          <iframe
            src={`https://www.youtube.com/embed/${video.youtubeVideoId}`}
            title={video.title || 'סרטון'}
            className="h-full w-full"
            allowFullScreen
          />
        </div>
      )}

      {video?.title && (
        <h1 className="text-2xl font-bold text-slate-900">{video.title}</h1>
      )}
      {video?.description && (
        <p className="mt-2 text-sm text-slate-600 whitespace-pre-line">{video.description}</p>
      )}

      {!video && !loading && (
        <p className="text-sm text-slate-500 mb-4">מציג תגובות עבור סרטון: {videoId}</p>
      )}

      {activeVideoId && <CommentSection videoId={activeVideoId} />}
    </div>
  );
}