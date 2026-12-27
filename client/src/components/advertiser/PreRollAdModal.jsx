import { useState, useEffect, useRef, useMemo } from 'react';
import { trackAdEvent } from '../../services/businessService';
import { getYoutubeEmbedUrl, isValidHttpUrl } from '../advertiser/advertiserUtils';

const SKIP_DELAY_SECONDS = 5;

export default function PreRollAdModal({ ads = [], onAdComplete }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsState, setSecondsState] = useState({
    adId: null,
    seconds: SKIP_DELAY_SECONDS,
  });
  const reportedIdsRef = useRef(new Set());

  const currentAd = ads[currentIndex] || null;
  const secondsLeft =
    secondsState.adId === currentAd?._id
      ? secondsState.seconds
      : SKIP_DELAY_SECONDS;
  const totalAds = ads.length;
  const hasNextAd = currentIndex < totalAds - 1;

  const embedUrl = useMemo(() => {
    const base = getYoutubeEmbedUrl(currentAd?.creative?.youtubeUrl);
    if (!base) return null;
    // mute=1 מאפשר ניגון אוטומטי חלק בדפדפנים (כמו Chrome) שמונעים autoplay עם סאונד
    return `${base}?autoplay=1&mute=1&rel=0&iv_load_policy=3`;
  }, [currentAd?.creative?.youtubeUrl]);

  const safeTargetUrl = useMemo(() => {
    const url = currentAd?.creative?.targetUrl || '';
    return isValidHttpUrl(url) ? url : null;
  }, [currentAd?.creative?.targetUrl]);

  // דיווח חשיפה חד-פעמי לכל מודעה (עמיד בפני StrictMode)
  useEffect(() => {
    const adId = currentAd?._id;
    if (!adId || reportedIdsRef.current.has(adId)) return;
    reportedIdsRef.current.add(adId);

    trackAdEvent(adId, 'impression').catch(() => {
      // ממשיכים בנגינה גם אם תיעוד החשיפה נכשל
    });
  }, [currentAd?._id]);

  // טיימר ספירה לאחור של 5 שניות בכל החלפת מודעה
  useEffect(() => {
    if (!currentAd?._id) return undefined;

    const timerId = setInterval(() => {
      setSecondsState((current) => {
        const previous =
          current.adId === currentAd._id
            ? current.seconds
            : SKIP_DELAY_SECONDS;
        if (previous <= 1) {
          clearInterval(timerId);
          return { adId: currentAd._id, seconds: 0 };
        }
        return { adId: currentAd._id, seconds: previous - 1 };
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [currentAd?._id]);

  if (!currentAd) return null;

  const canSkip = secondsLeft === 0;

  const handleLearnMoreClick = () => {
    if (!currentAd._id) return;
    trackAdEvent(currentAd._id, 'click').catch(() => {
      // לא חוסמים את פתיחת הקישור
    });
  };

  const handleSkipOrNext = () => {
    if (!canSkip) return;
    if (hasNextAd) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      onAdComplete();
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="פרסומת לפני הסרטון"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
    >
      <div className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* סרגל עליון */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="shrink-0 rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
              ממומן{totalAds > 1 ? ` · ${currentIndex + 1} מתוך ${totalAds}` : ''}
            </span>
            <p className="truncate text-sm font-semibold text-white">
              {currentAd.creative?.title || currentAd.name}
            </p>
          </div>
          <span className="shrink-0 text-xs text-slate-400">
            הסרטון יתחיל מיד לאחר הפרסומת
          </span>
        </div>

        {/* תוכן המודעה */}
        {embedUrl ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              key={currentAd._id}
              src={embedUrl}
              title={currentAd.creative?.title || 'פרסומת'}
              className="h-full w-full"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-6 py-12 text-center sm:min-h-[380px]">
            <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              תוכן מקודם · YedidNefesh
            </span>
            <h2 className="max-w-2xl text-2xl font-bold text-white sm:text-3xl">
              {currentAd.creative?.title}
            </h2>
            {currentAd.creative?.description && (
              <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                {currentAd.creative.description}
              </p>
            )}
          </div>
        )}

        {/* סרגל תחתון */}
        <div className="flex flex-col justify-between gap-4 border-t border-slate-800 bg-slate-950/90 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <div className="min-w-0 flex-1">
            {embedUrl && currentAd.creative?.description && (
              <p className="line-clamp-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {currentAd.creative.description}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {safeTargetUrl && (
              <a
                href={safeTargetUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleLearnMoreClick}
                className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-500"
              >
                לפרטים נוספים 🔗
              </a>
            )}

            <button
              type="button"
              disabled={!canSkip}
              onClick={handleSkipOrNext}
              className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                canSkip
                  ? 'border-white bg-white text-slate-950 hover:bg-slate-200'
                  : 'cursor-not-allowed border-slate-700 bg-slate-800 text-slate-400'
              }`}
            >
              {canSkip
                ? hasNextAd
                  ? 'דלג למודעה הבאה ⏭️'
                  : 'דלג על הפרסומת ⏭️'
                : `ניתן לדלג בעוד ${secondsLeft} שניות...`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}