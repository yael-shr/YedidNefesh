import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getRelatedVideosApi } from '../../services/videoService';

export const RelatedVideosSidebar = ({ currentVideoId }) => {
  const [relatedVideos, setRelatedVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentVideoId) return;

    let isActive = true;
    const fetchRelated = async () => {
      try {
        setLoading(true);
        setError('');
        const videos = await getRelatedVideosApi(currentVideoId);
        if (isActive) {
          setRelatedVideos(Array.isArray(videos) ? videos : []);
        }
      } catch (err) {
        if (isActive) {
          console.error('שגיאה שטעינת סרטונים מומלצים:', err);
          setError('לא ניתן לטעון סרטונים מומלצים');
        }
            } finally {
        if (isActive) setLoading(false);
      }
      
    };

    fetchRelated();
    return () => {
      isActive = false;
    };
  }, [currentVideoId]);

  // מצב טעינה (Skeleton Loader)
  if (loading) {
    return (
      <aside className="w-full space-y-4 dir-rtl">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">סרטונים מומלצים</h3>
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="flex gap-3 animate-pulse">
            <div className="h-20 w-32 shrink-0 rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-3/5 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        ))}
      </aside>
    );
  }

  if (error || relatedVideos.length === 0) {
    return null; // אם אין סרטונים או שיש שגיאה, לא מציגים את הסרגל
  }

  return (
    <aside className="w-full space-y-3 dir-rtl">
      <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">
        סרטונים מומלצים
      </h3>

      <div className="flex flex-col gap-3">
        {relatedVideos.map((video) => {
          const videoId = video._id || video.id;
          const channelName = video.channelId?.name || 'ערוץ תוכן';
          const viewsCount = video.viewsCount || 0;

          return (
            <Link
              key={videoId}
              to={`/watch/${videoId}`}
              className="group flex gap-3 rounded-xl p-1.5 transition hover:bg-slate-100 dark:hover:bg-slate-800/60"
            >
              {/* תמונת תזכיר (Thumbnail) */}
              <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl bg-slate-900">
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>

              {/* פרטי הסרטון */}
              <div className="flex flex-1 flex-col justify-between py-0.5 min-w-0">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 line-clamp-2 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition">
                    {video.title}
                  </h4>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {channelName}
                  </p>
                </div>

                <div className="text-[10px] text-slate-400 dark:text-slate-500">
                  {viewsCount.toLocaleString()} צפיות
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </aside>
  );
};

export default RelatedVideosSidebar;