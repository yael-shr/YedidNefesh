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
      className="cursor-pointer rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm transition hover:shadow-md"
      dir="rtl"
    >
      <div className="space-y-2">
        <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
          ממומן
        </span>
        <h3 className="text-lg font-semibold text-gray-900">{creative.title}</h3>
      </div>
    </div>
  );
}