import { useState, useEffect, useRef, useMemo } from 'react';
import { trackAdEvent } from '../../services/businessService';
import { getYoutubeEmbedUrl, isValidHttpUrl } from '../advertiser/advertiserUtils';
import { markPreRollShown, recordGuestAdImpression } from './adPacing';

const SKIP_DELAY_SECONDS = 5;
const AUTO_CLOSE_LAST_AD = true;

export default function PreRollAdModal({ ads = [], isGuest = false, onAdComplete }) {
  const [playback, setPlayback] = useState({
    index: 0,
    secondsLeft: SKIP_DELAY_SECONDS,
  });

  const reportedIdsRef = useRef(new Set());
  const markedShownRef = useRef(false);
  const completedRef = useRef(false);
  const onAdCompleteRef = useRef(onAdComplete);

  useEffect(() => {
    onAdCompleteRef.current = onAdComplete;
  }, [onAdComplete]);

  const currentAd = ads[playback.index] || null;
  const totalAds = ads.length;
  const hasNextAd = playback.index < totalAds - 1;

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

  // עדכון טיימר ה-Cooldown ודיווח חשיפה חד-פעמי לכל מודעה (עמיד בפני StrictMode)
  useEffect(() => {
    const adId = currentAd?._id;
    if (!adId) return;

    if (!markedShownRef.current) {
      markedShownRef.current = true;
      markPreRollShown();
    }

    if (reportedIdsRef.current.has(adId)) return;
    reportedIdsRef.current.add(adId);

    if (isGuest) {
      recordGuestAdImpression(adId);
    }

    trackAdEvent(adId, 'impression').catch(() => {
      // ממשיכים בנגינה גם אם תיעוד החשיפה נכשל
    });
  }, [currentAd?._id, isGuest]);

  // טיימר ספירה לאחור של 5 שניות ומעבר למודעה הבאה (בלי setState ישיר בתוך useEffect)
  useEffect(() => {
    if (!currentAd?._id) return undefined;

    const timerId = setInterval(() => {
      setPlayback((prev) => {
        if (prev.secondsLeft <= 1) {
          if (prev.index < totalAds - 1) {
            return {
              index: prev.index + 1,
              secondsLeft: SKIP_DELAY_SECONDS,
            };
          }
          clearInterval(timerId);
          return { ...prev, secondsLeft: 0 };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [playback.index, currentAd?._id, totalAds]);

  // סגירה אוטומטית בתום המודעה האחרונה כדי להתחיל את הסרטון
  useEffect(() => {
    if (!currentAd?._id || playback.secondsLeft !== 0 || hasNextAd) return;

    if (AUTO_CLOSE_LAST_AD && !completedRef.current) {
      completedRef.current = true;
      onAdCompleteRef.current?.();
    }
  }, [playback.secondsLeft, currentAd?._id, hasNextAd]);

  if (!currentAd) return null;

  const canFinishLastAd = !hasNextAd && playback.secondsLeft === 0;

  const handleLearnMoreClick = () => {
    if (!currentAd._id) return;
    trackAdEvent(currentAd._id, 'click').catch(() => {
      // לא חוסמים את פתיחת הקישור
    });
  };

  const handleFinishClick = () => {
    if (!canFinishLastAd || completedRef.current) return;
    completedRef.current = true;
    onAdCompleteRef.current?.();
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="פרסומת לפני הסרטון"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-2xl transition-colors dark:border-slate-800/80 dark:bg-[#161F33]">
        {/* סרגל עליון */}
        <div className="flex items-center justify-between gap-3 border-b border-stone-200/80 px-4 py-3 dark:border-slate-800/80">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="shrink-0 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#B45309] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              ממומן{totalAds > 1 ? ` · ${playback.index + 1} מתוך ${totalAds}` : ''}
            </span>
            <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
              {currentAd.creative?.title || currentAd.name}
            </p>
          </div>
          <span className="shrink-0 text-xs text-[#64748B] dark:text-[#94A3B8]">
            הסרטון יתחיל מיד לאחר {totalAds > 1 ? 'הפרסומות' : 'הפרסומת'}
          </span>
        </div>

        {/* תוכן המודעה */}
        {embedUrl ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              key={`${currentAd._id}-${playback.index}`}
              src={embedUrl}
              title={currentAd.creative?.title || 'פרסומת'}
              className="h-full w-full"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 bg-gradient-to-br from-[#FAFAF9] via-stone-100 to-stone-50 px-6 py-12 text-center dark:from-[#0F1629] dark:via-[#161F33] dark:to-[#0B1120] sm:min-h-[380px]">
            <span className="rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
              תוכן מקודם · YedidNefesh
            </span>
            <h2 className="max-w-2xl text-2xl font-bold text-[#0F172A] dark:text-white sm:text-3xl">
              {currentAd.creative?.title}
            </h2>
            {currentAd.creative?.description && (
              <p className="max-w-xl text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8] sm:text-base">
                {currentAd.creative.description}
              </p>
            )}
          </div>
        )}

        {/* סרגל תחתון */}
        <div className="flex flex-col justify-between gap-4 border-t border-stone-200/80 bg-stone-50/90 px-4 py-4 dark:border-slate-800/80 dark:bg-[#0F1629]/90 sm:flex-row sm:items-center sm:px-5">
          <div className="min-w-0 flex-1">
            {embedUrl && currentAd.creative?.description && (
              <p className="line-clamp-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8] sm:text-sm">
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
                className="rounded-full bg-[#D81B45] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
              >
                לפרטים נוספים 🔗
              </a>
            )}

            {hasNextAd ? (
              <span className="rounded-full border border-stone-200 bg-stone-100 px-5 py-2.5 text-sm font-semibold text-[#64748B] dark:border-slate-800 dark:bg-[#0F1629] dark:text-[#94A3B8]">
                מודעה הבאה בעוד {playback.secondsLeft} שניות...
              </span>
            ) : AUTO_CLOSE_LAST_AD ? (
              <span className="rounded-full border border-stone-200 bg-stone-100 px-5 py-2.5 text-sm font-semibold text-[#64748B] dark:border-slate-800 dark:bg-[#0F1629] dark:text-[#94A3B8]">
                הסרטון יתחיל בעוד {playback.secondsLeft} שניות...
              </span>
            ) : (
              <button
                type="button"
                disabled={!canFinishLastAd}
                onClick={handleFinishClick}
                className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                  canFinishLastAd
                    ? 'border-stone-200/80 bg-white text-[#0F172A] shadow-xs hover:bg-stone-100 dark:border-slate-700 dark:bg-[#161F33] dark:text-white dark:hover:bg-[#1D2840]'
                    : 'cursor-not-allowed border-stone-200 bg-stone-100 text-[#64748B] dark:border-slate-800 dark:bg-[#0F1629] dark:text-[#94A3B8]'
                }`}
              >
                {canFinishLastAd
                  ? 'לצפייה בסרטון ⏭️'
                  : `ניתן להמשיך בעוד ${playback.secondsLeft} שניות...`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}