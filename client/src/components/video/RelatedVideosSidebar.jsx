import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getRelatedVideosApi } from '../../services/videoService';
import { useTranslation } from 'react-i18next';
import { timeAgo } from '../../utils/timeAgo';

export const RelatedVideosSidebar = ({ currentVideoId }) => {
  const { i18n } = useTranslation();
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
      <aside dir="rtl" className="w-full space-y-4">
        <h3 className="mb-3 text-base font-bold text-[#0F172A] dark:text-white">
          {i18n.language === 'en' ? 'Related videos' : 'סרטונים מומלצים'}
        </h3>
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="flex animate-pulse gap-3">
            <div className="h-20 w-32 shrink-0 rounded-xl bg-stone-200 dark:bg-[#161F33]" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-5/6 rounded bg-stone-200 dark:bg-[#161F33]" />
              <div className="h-3 w-3/5 rounded bg-stone-200 dark:bg-[#161F33]" />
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
    <aside dir="rtl" className="w-full space-y-3">
        <h3 className="mb-3 text-base font-bold text-[#0F172A] dark:text-white">
        {i18n.language === 'en' ? 'Related videos' : 'סרטונים מומלצים'}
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
              className="group flex gap-3 rounded-2xl border border-transparent p-1.5 transition hover:border-stone-200/80 hover:bg-white hover:shadow-xs dark:hover:border-slate-800/60 dark:hover:bg-[#161F33]"
            >
              {/* תמונת תזכיר (Thumbnail) */}
              <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl bg-stone-100 dark:bg-[#0F1629]">
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>

              {/* פרטי הסרטון */}
              <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                <div>
                  <h4 className="line-clamp-2 text-xs font-bold text-[#0F172A] transition group-hover:text-[#D81B45] dark:text-white dark:group-hover:text-rose-400">
                    {video.title}
                  </h4>
                  <p className="mt-1 truncate text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    {channelName}
                  </p>
                </div>

                <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]/80">
                  {viewsCount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'he-IL')} {i18n.language === 'en' ? 'views' : 'צפיות'}
                  {video.createdAt && (
                    <span className="mx-1">·</span>
                  )}
                  {video.createdAt && timeAgo(video.createdAt, i18n.language)}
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