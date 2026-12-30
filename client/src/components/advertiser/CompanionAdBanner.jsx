import { useEffect, useRef, useMemo } from 'react';
import { trackAdEvent } from '../../services/businessService';
import { isValidHttpUrl } from './advertiserUtils';
import { recordGuestAdImpression } from './adPacing';

export default function CompanionAdBanner({ ad, isGuest = false }) {
  const reportedIdRef = useRef(null);

  const safeTargetUrl = useMemo(() => {
    const url = ad?.creative?.targetUrl || '';
    return isValidHttpUrl(url) ? url : null;
  }, [ad?.creative?.targetUrl]);

  useEffect(() => {
    const adId = ad?._id;
    if (!adId || reportedIdRef.current === adId) return;
    reportedIdRef.current = adId;

    if (isGuest) {
      recordGuestAdImpression(adId);
    }

    trackAdEvent(adId, 'impression').catch(() => {
      // לא מפריעים לצפייה גם אם תיעוד החשיפה נכשל
    });
  }, [ad?._id, isGuest]);

  if (!ad) return null;

  const handleClick = () => {
    if (!ad._id) return;
    trackAdEvent(ad._id, 'click').catch(() => {});
  };

  return (
    <aside
      dir="rtl"
      aria-label="תוכן ממומן"
      className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/30 bg-slate-900/90 px-4 py-3.5 shadow-sm sm:flex-row sm:items-center sm:px-5"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
            ממומן
          </span>
          <p className="truncate text-sm font-bold text-white">
            {ad.creative?.title || ad.name}
          </p>
        </div>
        {ad.creative?.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-300">
            {ad.creative.description}
          </p>
        )}
      </div>

      {safeTargetUrl && (
        <a
          href={safeTargetUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleClick}
          className="shrink-0 self-start rounded-xl bg-amber-600 px-4 py-2 text-center text-xs font-bold text-slate-950 transition hover:bg-amber-500 sm:self-center sm:text-sm"
        >
          לפרטים נוספים
        </a>
      )}
    </aside>
  );
}