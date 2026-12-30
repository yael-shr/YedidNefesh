import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { trackAdEvent } from '../../services/businessService';
import { getYoutubeEmbedUrl, isValidHttpUrl } from '../advertiser/advertiserUtils';
import { markPreRollShown, recordGuestAdImpression } from './adPacing';

const SKIP_DELAY_SECONDS = 10;

let ytApiPromise = null;

function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is not available'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise((resolve, reject) => {
    let pollId = null;
    let settled = false;

    const timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (pollId) clearInterval(pollId);
      ytApiPromise = null;
      reject(new Error('YouTube IFrame API load timeout'));
    }, 8000);

    const resolveApi = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      if (pollId) clearInterval(pollId);
      resolve(window.YT);
    };

    const rejectApi = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      if (pollId) clearInterval(pollId);
      ytApiPromise = null;
      reject(err);
    };

    const existingReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof existingReady === 'function') {
        existingReady();
      }
      resolveApi();
    };

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => rejectApi(new Error('Failed to load YouTube IFrame API'));
      document.head.appendChild(tag);
    } else {
      pollId = setInterval(() => {
        if (window.YT?.Player) {
          resolveApi();
        }
      }, 100);
    }
  });

  return ytApiPromise;
}

function extractYouTubeEmbedInfo(embedBaseUrl) {
  if (!embedBaseUrl) return null;
  try {
    const parsed = new URL(embedBaseUrl);
    const parts = parsed.pathname.split('/').filter(Boolean);
    const embedIdx = parts.indexOf('embed');
    const videoId = embedIdx !== -1 ? parts[embedIdx + 1] : parts[parts.length - 1];
    if (!videoId || !/^[\w-]{6,20}$/.test(videoId)) return null;

    const host =
      parsed.origin === 'https://www.youtube-nocookie.com'
        ? 'https://www.youtube-nocookie.com'
        : 'https://www.youtube.com';

    return { videoId, host };
  } catch {
    return null;
  }
}

export default function PreRollAdModal({ ads = [], isGuest = false, onAdComplete }) {
  const [adIndex, setAdIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [errorAdKey, setErrorAdKey] = useState('');
  const [adProgress, setAdProgress] = useState({
    adKey: '',
    duration: 0,
    currentTime: 0,
    secondsRemaining: null,
  });
  const [wallTimer, setWallTimer] = useState({
    adKey: '',
    elapsed: 0,
    unstartedSeconds: 0,
  });

  const reportedIdsRef = useRef(new Set());
  const markedShownRef = useRef(false);
  const completedRef = useRef(false);
  const currentIndexRef = useRef(0);
  const isMutedRef = useRef(true);
  const playerStateRef = useRef(-1);
  const hasStartedRef = useRef(false);
  const playerHostRef = useRef(null);
  const playerRef = useRef(null);
  const onAdCompleteRef = useRef(onAdComplete);
  const advanceRef = useRef(null);

  useEffect(() => {
    onAdCompleteRef.current = onAdComplete;
  }, [onAdComplete]);

  useEffect(() => {
    currentIndexRef.current = adIndex;
  }, [adIndex]);

  const currentAd = ads[adIndex] || null;
  const totalAds = ads.length;
  const hasNextAd = adIndex < totalAds - 1;
  const adKey = currentAd?._id ? `${currentAd._id}-${adIndex}` : '';

  const embedInfo = useMemo(() => {
    const base = getYoutubeEmbedUrl(currentAd?.creative?.youtubeUrl);
    return extractYouTubeEmbedInfo(base);
  }, [currentAd?.creative?.youtubeUrl]);

  const safeTargetUrl = useMemo(() => {
    const url = currentAd?.creative?.targetUrl || '';
    return isValidHttpUrl(url) ? url : null;
  }, [currentAd?.creative?.targetUrl]);

  const handleAdvance = useCallback(
    (expectedIndex) => {
      if (completedRef.current || currentIndexRef.current !== expectedIndex) return;

      if (expectedIndex < totalAds - 1) {
        const nextIndex = expectedIndex + 1;
        currentIndexRef.current = nextIndex;
        setAdIndex(nextIndex);
        return;
      }

      completedRef.current = true;
      onAdCompleteRef.current?.();
    },
    [totalAds]
  );

  useEffect(() => {
    advanceRef.current = handleAdvance;
  }, [handleAdvance]);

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

  // מונה זמן גיבוי (למודעת טקסט ולמניעת היתקעות אםautoplay נחסם או שלא מתקבל אורך)
  useEffect(() => {
    if (!adKey) return undefined;

    const timerId = setInterval(() => {
      setWallTimer((prev) => {
        const baseElapsed = prev.adKey === adKey ? prev.elapsed : 0;
        const baseUnstarted = prev.adKey === adKey ? prev.unstartedSeconds : 0;
        const state = playerStateRef.current;
        // מצב BUFFERING (3) נחשב עדיין כטעינה לגיטימית ולא כתקיעה
        const isWaitingToStart = !hasStartedRef.current && state !== 3;

        return {
          adKey,
          elapsed: baseElapsed + 1,
          unstartedSeconds: isWaitingToStart ? baseUnstarted + 1 : baseUnstarted,
        };
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [adKey]);

  // טעינת נגן YouTube, קריאת אורך הסרטון בזמן אמת והאזנה לסיום (ENDED)
  useEffect(() => {
    if (!adKey || !embedInfo || !playerHostRef.current) return undefined;

    let cancelled = false;
    let progressInterval = null;
    const hostElement = playerHostRef.current;
    const activeIndex = currentIndexRef.current;

    playerStateRef.current = -1;
    hasStartedRef.current = false;

    const stopPolling = () => {
      if (progressInterval) {
        clearInterval(progressInterval);
        progressInterval = null;
      }
    };

    const readPlayerProgress = (player, YT) => {
      if (cancelled || !player) return;
      try {
        const state = player.getPlayerState?.();
        if (typeof state === 'number') {
          playerStateRef.current = state;
          if (state === (YT.PlayerState?.PLAYING ?? 1)) {
            hasStartedRef.current = true;
          }
          if (state === (YT.PlayerState?.ENDED ?? 0)) {
            stopPolling();
            advanceRef.current?.(activeIndex);
            return;
          }
        }

        const duration = player.getDuration?.();
        const currentTime = player.getCurrentTime?.();
        if (
          typeof duration === 'number' &&
          Number.isFinite(duration) &&
          duration > 0 &&
          typeof currentTime === 'number' &&
          Number.isFinite(currentTime)
        ) {
          const nextRemaining = Math.max(0, Math.ceil(duration - currentTime));
          setAdProgress((prev) => {
            if (
              prev.adKey === adKey &&
              prev.duration === duration &&
              prev.secondsRemaining === nextRemaining &&
              Math.floor(prev.currentTime) === Math.floor(currentTime)
            ) {
              return prev;
            }
            return {
              adKey,
              duration,
              currentTime,
              secondsRemaining: nextRemaining,
            };
          });
        }
      } catch {
        // הנגן עדיין נטען או נהרס
      }
    };

    const startPolling = (player, YT) => {
      stopPolling();
      readPlayerProgress(player, YT);
      progressInterval = setInterval(() => {
        readPlayerProgress(player, YT);
      }, 250);
    };

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !hostElement) return;

        hostElement.innerHTML = '';
        const mountEl = document.createElement('div');
        mountEl.className = 'h-full w-full';
        hostElement.appendChild(mountEl);

        playerRef.current = new YT.Player(mountEl, {
          host: embedInfo.host,
          videoId: embedInfo.videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 1,
            rel: 0,
            iv_load_policy: 3,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              try {
                if (isMutedRef.current) {
                  event.target.mute?.();
                } else {
                  event.target.unMute?.();
                }
                event.target.playVideo?.();
              } catch {
                // מתעלמים במקרה שחסימת דפדפן מונעת autoplay
              }
              startPolling(event.target, YT);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              readPlayerProgress(event.target, YT);
            },
            onError: () => {
              if (cancelled) return;
              stopPolling();
              setErrorAdKey(adKey);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setErrorAdKey(adKey);
        }
      });

    return () => {
      cancelled = true;
      stopPolling();
      if (playerRef.current) {
        try {
          playerRef.current.destroy?.();
        } catch {
          // מתעלמים משגיאת פירוק נגן
        }
        playerRef.current = null;
      }
      hostElement.innerHTML = '';
    };
  }, [adKey, embedInfo]);

  if (!currentAd) return null;

  const videoFailed = Boolean(embedInfo) && errorAdKey === adKey;
  const showVideoPlayer = Boolean(embedInfo) && !videoFailed;

  const hasCurrentProgress = showVideoPlayer && adProgress.adKey === adKey;
  const adDuration =
    hasCurrentProgress && adProgress.duration > 0 ? adProgress.duration : null;
  const adCurrentTime = hasCurrentProgress ? adProgress.currentTime : 0;
  const adSecondsRemaining = hasCurrentProgress ? adProgress.secondsRemaining : null;

  const currentElapsed = wallTimer.adKey === adKey ? wallTimer.elapsed : 0;
  const currentUnstartedSeconds =
    wallTimer.adKey === adKey ? wallTimer.unstartedSeconds : 0;

  // עד 10 שניות (כולל 6 שניות וסטיות עיגול קלות מ-YouTube) = ללא כפתור דילוג
  const isShortAd =
    adDuration !== null && Math.floor(adDuration) <= SKIP_DELAY_SECONDS;
  const isLoadingDuration = showVideoPlayer && adDuration === null;
  const isStalled =
    showVideoPlayer &&
    (currentUnstartedSeconds >= SKIP_DELAY_SECONDS ||
      (adDuration === null && currentElapsed >= SKIP_DELAY_SECONDS));

  const videoSkipSecondsLeft =
    adDuration !== null
      ? Math.max(0, Math.ceil(SKIP_DELAY_SECONDS - adCurrentTime))
      : SKIP_DELAY_SECONDS;
  const textSkipSecondsLeft = Math.max(0, SKIP_DELAY_SECONDS - currentElapsed);
  const skipSecondsLeft = showVideoPlayer ? videoSkipSecondsLeft : textSkipSecondsLeft;

  const canContinue =
    isStalled || (!isLoadingDuration && !isShortAd && skipSecondsLeft === 0);

  const handleLearnMoreClick = () => {
    if (!currentAd._id) return;
    trackAdEvent(currentAd._id, 'click').catch(() => {
      // לא חוסמים את פתיחת הקישור
    });
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    const player = playerRef.current;
    if (!player) return;
    try {
      if (nextMuted) {
        player.mute?.();
      } else {
        player.unMute?.();
        player.setVolume?.(100);
      }
    } catch {
      // הנגן עדיין לא מוכן
    }
  };

  const handleContinueClick = () => {
    if (!canContinue) return;
    handleAdvance(adIndex);
  };

  const headerStatusText = !showVideoPlayer
    ? 'תוכן מקודם'
    : isLoadingDuration
      ? isStalled
        ? 'לא ניתן לקרוא את אורך הסרטון — אפשר להמשיך'
        : 'טוען פרסומת...'
      : isShortAd
        ? `פרסומת קצרה (${Math.floor(adDuration)} שנ׳)`
        : adSecondsRemaining !== null && adSecondsRemaining > 0
          ? `הפרסומת מסתיימת בעוד ${adSecondsRemaining} שנ׳`
          : 'הסרטון יתחיל אוטומטית בסיום הפרסומת';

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
              ממומן{totalAds > 1 ? ` · ${adIndex + 1} מתוך ${totalAds}` : ''}
            </span>
            <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
              {currentAd.creative?.title || currentAd.name}
            </p>
          </div>
          <span className="shrink-0 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {headerStatusText}
          </span>
        </div>

        {/* נגן וידאו YouTube דרך ה-IFrame API */}
        {embedInfo && (
          <div className={showVideoPlayer ? 'aspect-video w-full bg-black' : 'hidden'}>
            <div ref={playerHostRef} className="h-full w-full" />
          </div>
        )}

        {/* מודעת טקסט (או גיבוי במקרה שהסרטון לא נטען) */}
        {!showVideoPlayer && (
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
            {showVideoPlayer && currentAd.creative?.description && (
              <p className="line-clamp-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8] sm:text-sm">
                {currentAd.creative.description}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {showVideoPlayer && (
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'הפעל קול' : 'השתק'}
                className="cursor-pointer rounded-full border border-stone-200/80 bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] shadow-xs transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#161F33] dark:text-slate-200 dark:hover:bg-[#1D2840]"
              >
                {isMuted ? '🔇 הפעל קול' : '🔊 השתק'}
              </button>
            )}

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

            {isShortAd && !isStalled ? (
              <span className="rounded-full border border-stone-200 bg-stone-100 px-5 py-2.5 text-sm font-semibold text-[#64748B] dark:border-slate-800 dark:bg-[#0F1629] dark:text-[#94A3B8]">
                {adSecondsRemaining !== null && adSecondsRemaining > 0
                  ? hasNextAd
                    ? `מודעה הבאה בעוד ${adSecondsRemaining} שנ׳`
                    : `הסרטון יתחיל בעוד ${adSecondsRemaining} שנ׳`
                  : hasNextAd
                    ? 'עובר למודעה הבאה...'
                    : 'הסרטון מתחיל...'}
              </span>
            ) : (
              <button
                type="button"
                disabled={!canContinue}
                onClick={handleContinueClick}
                className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                  canContinue
                    ? 'cursor-pointer border-stone-200/80 bg-white text-[#0F172A] shadow-xs hover:bg-stone-100 dark:border-slate-700 dark:bg-[#161F33] dark:text-white dark:hover:bg-[#1D2840]'
                    : 'cursor-not-allowed border-stone-200 bg-stone-100 text-[#64748B] dark:border-slate-800 dark:bg-[#0F1629] dark:text-[#94A3B8]'
                }`}
              >
                {canContinue
                  ? hasNextAd
                    ? 'דלג למודעה הבאה ⏭️'
                    : 'דלג לווידאו ⏭️'
                  : isLoadingDuration
                    ? 'טוען פרסומת...'
                    : `ניתן לדלג בעוד ${skipSecondsLeft} שניות...`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}