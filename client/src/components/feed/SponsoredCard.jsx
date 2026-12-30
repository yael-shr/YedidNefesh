import { useEffect } from 'react';
import { trackAdEvent } from '../../services/advertiserService';

export default function SponsoredCard({ adData }) {
  const { _id, creative } = adData;

  // דיווח חשיפה אוטומטי בעת טעינת המודעה למסך
  useEffect(() => {
    trackAdEvent(_id, 'impression').catch((err) =>
      console.error('Impression error:', err)
    );
  }, [_id]);

  const handleClick = () => {
    trackAdEvent(_id, 'click').catch((err) =>
      console.error('Click error:', err)
    );
    window.open(creative.targetUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      onClick={handleClick}
      className="group cursor-pointer rounded-2xl border border-amber-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#D81B45]/30 hover:shadow-md dark:border-amber-500/25 dark:bg-[#161F33] dark:hover:border-[#D81B45]/35 dark:hover:shadow-[0_10px_28px_-14px_rgba(216,27,69,0.3)]"
      dir="rtl"
    >
      <div className="space-y-2.5">
        <span className="inline-flex items-center rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
          ממומן
        </span>
        <h3 className="text-lg font-bold text-[#0F172A] transition group-hover:text-[#D81B45] dark:text-white dark:group-hover:text-rose-400">
          {creative.title}
        </h3>
        {creative.description && (
          <p className="line-clamp-2 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
            {creative.description}
          </p>
        )}
      </div>
    </div>
  );
}