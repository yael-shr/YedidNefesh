import { useCallback, useEffect, useRef, useState } from 'react';
import { getVideoById, recordVideoView } from '../services/videoService';
import { getReactionState } from '../services/reactionService';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';
import { getPreRollAds } from '../services/businessService';
import {
  evaluatePreRollOnVideoOpen,
  addWatchedSeconds,
  getGuestCappedCampaignIds,
} from '../components/advertiser/adPacing';

export function useWatchPage(videoId, locationState, auth) {
  const { user, isAuthenticated, loading: authLoading } = auth;
  const isGuest = !isAuthenticated;
  const [video, setVideo] = useState(locationState?.video || null);
  const [loading, setLoading] = useState(!locationState?.video);
  const [error, setError] = useState('');
  const [viewError, setViewError] = useState('');
  const [reactionState, setReactionState] = useState(null);
  const [favoriteStatus, setFavoriteStatus] = useState({
    videoId: '',
    userId: '',
    isFavorite: false,
  });
  const [favoritesError, setFavoritesError] = useState(null);

  // מניעת הערכה כפולה של תזמון הפרסומת ב-React StrictMode
  const countedVideoIdRef = useRef(null);
  const adDecisionRef = useRef({ videoId: null, shouldShow: false });
  // מעקב זמן צפייה פעיל לכל סרטון
  const trackedSecRef = useRef({ videoId: null, seconds: 0 });

  const [adState, setAdState] = useState({
    videoId: null,
    status: 'loading',
    preRollAds: [],
    companionAd: null,
  });

  useEffect(() => {
    let isActive = true;

    const loadVideo = async () => {
      if (!videoId) {
        setLoading(false);
        setError('מזהה סרטון חסר');
        return;
      }
      try {
        const videoData = await getVideoById(videoId);
        const resolvedVideo = videoData?.video ?? videoData ?? null;
        if (!resolvedVideo || (!resolvedVideo._id && !resolvedVideo.youtubeVideoId)) {
          throw new Error('הסרטון לא נמצא');
        }
        if (isActive) setVideo(resolvedVideo);

        try {
          const viewResult = await recordVideoView(videoId);
          if (isActive && viewResult?.counted) {
            setVideo((current) =>
              current
                ? { ...current, viewsCount: viewResult.viewsCount }
                : current
            );
          }
        } catch (viewErr) {
          if (isActive) {
            setViewError(
              viewErr?.response?.data?.error?.message ||
                viewErr?.message ||
                'לא ניתן לעדכן את היסטוריית הצפייה'
            );
          }
        }
      } catch (err) {
        if (isActive) {
          if (!locationState?.video) setVideo(null);
          setError(
            err?.response?.data?.message ||
              err?.response?.data?.error?.message ||
              err?.message ||
              'לא ניתן לטעון את הסרטון'
          );
        }
      } finally {
        if (isActive) setLoading(false);
      }
    };

    loadVideo();
    return () => {
      isActive = false;
    };
  }, [videoId, locationState?.video]);

  useEffect(() => {
    const activeId = video?._id || videoId;
    if (authLoading || !isAuthenticated || !user?._id || !activeId) {
      return undefined;
    }

    let isActive = true;
    getReactionState({
      targetType: 'video',
      targetId: activeId,
      videoId: activeId,
    })
      .then((state) => {
        if (isActive) {
          setReactionState(state ? { ...state, videoId: activeId } : null);
        }
      })
      .catch(() => {
        if (isActive) setReactionState({ videoId: activeId });
      });

    return () => {
      isActive = false;
    };
  }, [authLoading, isAuthenticated, user?._id, video?._id, videoId]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user?._id || !videoId) return undefined;

    let isActive = true;
    const userId = String(user._id);
    getFavorites()
      .then((favorites) => {
        if (!isActive) return;
        setFavoriteStatus({
          videoId: String(videoId),
          userId,
          isFavorite: favorites.some(
            (entry) => String(entry.video?._id) === String(videoId)
          ),
        });
        setFavoritesError(null);
      })
      .catch((err) => {
        if (!isActive) return;
        setFavoritesError({
          videoId: String(videoId),
          userId,
          message: getFavoriteErrorMessage(
            err,
            'לא ניתן לטעון את מצב המועדפים'
          ),
        });
        setFavoriteStatus({
          videoId: String(videoId),
          userId,
          isFavorite: false,
        });
      });

    return () => {
      isActive = false;
    };
  }, [authLoading, isAuthenticated, user?._id, videoId]);

  const hasVideo = Boolean(video);
  const currentVideoId = video?._id ? String(video._id) : null;
  const currentStatus = video?.status;
  const hasYoutubeId = Boolean(video?.youtubeVideoId);
  const videoDurationSec = Number(video?.durationSec) || 0;
  const resolvedCategoryId =
    video?.categoryId?._id ||
    video?.category?._id ||
    (typeof video?.categoryId === 'string' ? video.categoryId : null) ||
    (typeof video?.category === 'string' ? video.category : null);

  const unavailableAd =
    currentStatus === 'private' ||
    currentStatus === 'hidden' ||
    currentStatus === 'deleted' ||
    currentStatus === 'blocked_embed' ||
    !hasYoutubeId;

  useEffect(() => {
    if (authLoading || loading || !hasVideo || !videoId) return undefined;
    if (currentVideoId && currentVideoId !== String(videoId)) return undefined;
    if (adState.videoId === videoId && adState.status !== 'loading') return undefined;
    if (unavailableAd) return undefined;

    const normalizedId = String(videoId);
    if (countedVideoIdRef.current !== normalizedId) {
      countedVideoIdRef.current = normalizedId;
      const decision = evaluatePreRollOnVideoOpen({ videoDurationSec });
      adDecisionRef.current = {
        videoId: normalizedId,
        shouldShow: decision.shouldShow,
      };
    }

    const shouldShowPreRoll =
      adDecisionRef.current.videoId === normalizedId &&
      adDecisionRef.current.shouldShow;

    // כשמגיע Pre-roll מבקשים 2 מודעות (1 ל-Pre-roll + 1 לבאנר מלווה); אחרת 1 לבאנר בלבד
    const requestedLimit = shouldShowPreRoll ? 2 : 1;
    const guestCappedIds = isGuest ? getGuestCappedCampaignIds() : [];

    let isActive = true;
    getPreRollAds({
      videoId: currentVideoId || videoId,
      videoCategoryId: resolvedCategoryId,
      limit: requestedLimit,
      ...(guestCappedIds.length > 0 && { excludeIds: guestCappedIds.join(',') }),
    })
      .then((ads) => {
        if (!isActive) return;
        const list = Array.isArray(ads) ? ads : [];
        setAdState((current) => {
          if (current.videoId === videoId && current.status !== 'loading') return current;
          if (shouldShowPreRoll && list.length > 0) {
            return {
              videoId,
              status: 'showing',
              preRollAds: [list[0]],
              companionAd: list[1] || null,
            };
          }
          return {
            videoId,
            status: 'done',
            preRollAds: [],
            companionAd: list[0] || null,
          };
        });
      })
      .catch(() => {
        if (!isActive) return;
        setAdState((current) => {
          if (current.videoId === videoId && current.status !== 'loading') return current;
          return {
            videoId,
            status: 'done',
            preRollAds: [],
            companionAd: null,
          };
        });
      });

    return () => {
      isActive = false;
    };
  }, [
    authLoading,
    loading,
    hasVideo,
    videoId,
    currentVideoId,
    unavailableAd,
    videoDurationSec,
    resolvedCategoryId,
    isGuest,
    adState.videoId,
    adState.status,
  ]);

  const adStatus = unavailableAd
    ? 'done'
    : adState.videoId === videoId
      ? adState.status
      : 'loading';
  const preRollAds =
    !unavailableAd && adState.videoId === videoId ? adState.preRollAds : [];
  const companionAd =
    !unavailableAd && adState.videoId === videoId ? adState.companionAd : null;

  // מעקב אחר שניות צפייה פעילה (כשהטאב גלוי ואין Pre-roll פתוח), מוגבל לאורך הסרטון
  useEffect(() => {
    if (loading || !hasVideo || !videoId || adStatus !== 'done') return undefined;
    if (currentVideoId && currentVideoId !== String(videoId)) return undefined;
    if (unavailableAd) return undefined;

    const normalizedId = String(videoId);
    if (trackedSecRef.current.videoId !== normalizedId) {
      trackedSecRef.current = { videoId: normalizedId, seconds: 0 };
    }

    const TICK_SEC = 10;
    const maxSec = videoDurationSec > 0 ? videoDurationSec : 3600;

    const intervalId = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (trackedSecRef.current.seconds >= maxSec) return;
      trackedSecRef.current.seconds += TICK_SEC;
      addWatchedSeconds(TICK_SEC);
    }, TICK_SEC * 1000);

    return () => clearInterval(intervalId);
  }, [
    loading,
    hasVideo,
    videoId,
    currentVideoId,
    unavailableAd,
    videoDurationSec,
    adStatus,
  ]);

  const completeAd = useCallback(() => {
    setAdState((current) => ({
      videoId,
      status: 'done',
      preRollAds: [],
      companionAd: current.videoId === videoId ? current.companionAd : null,
    }));
  }, [videoId]);

  const setCurrentReactionState = useCallback(
    (nextState) => {
      setReactionState(
        nextState ? { ...nextState, videoId } : null
      );
    },
    [videoId]
  );
  const visibleReactionState =
    reactionState?.videoId === videoId ? reactionState : null;

  return {
    video,
    setVideo,
    loading,
    error,
    viewError,
    reactionState: visibleReactionState,
    setReactionState: setCurrentReactionState,
    favoriteStatus,
    setFavoriteStatus,
    favoritesError,
    adStatus,
    preRollAds,
    companionAd,
    completeAd,
  };
}