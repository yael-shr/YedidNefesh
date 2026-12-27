import { useCallback, useEffect, useState } from 'react';
import { getVideoById, recordVideoView } from '../services/videoService';
import { getReactionState } from '../services/reactionService';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';
import { getPreRollAds } from '../services/businessService';

export function useWatchPage(videoId, locationState, auth) {
  const { user, isAuthenticated, loading: authLoading } = auth;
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
  const [adState, setAdState] = useState({
    videoId: null,
    status: 'loading',
    ads: [],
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
  const resolvedCategoryId =
    video?.categoryId?._id ||
    video?.category?._id ||
    (typeof video?.categoryId === 'string' ? video.categoryId : null) ||
    (typeof video?.category === 'string' ? video.category : null);

  useEffect(() => {
    if (loading || !hasVideo || !videoId) return undefined;
    if (currentVideoId && currentVideoId !== String(videoId)) return undefined;
    if (adState.videoId === videoId && adState.status !== 'loading') return undefined;

    const unavailable =
      currentStatus === 'private' ||
      currentStatus === 'hidden' ||
      currentStatus === 'deleted';
    const blockedEmbed = currentStatus === 'blocked_embed' || !hasYoutubeId;

    if (unavailable || blockedEmbed) return undefined;

    let isActive = true;
    getPreRollAds({
      videoId: currentVideoId || videoId,
      videoCategoryId: resolvedCategoryId,
      limit: 2,
    })
      .then((ads) => {
        if (!isActive) return;
        const list = Array.isArray(ads) ? ads : [];
        setAdState((current) => {
          if (current.videoId === videoId && current.status !== 'loading') return current;
          return list.length
            ? { videoId, status: 'showing', ads: list }
            : { videoId, status: 'done', ads: [] };
        });
      })
      .catch(() => {
        if (!isActive) return;
        setAdState({ videoId, status: 'done', ads: [] });
      });

    return () => {
      isActive = false;
    };
  }, [
    loading,
    hasVideo,
    videoId,
    currentVideoId,
    currentStatus,
    hasYoutubeId,
    resolvedCategoryId,
    adState.videoId,
    adState.status,
  ]);

  const completeAd = useCallback(() => {
    setAdState({ videoId, status: 'done', ads: [] });
  }, [videoId]);

  const unavailableAd =
    currentStatus === 'private' ||
    currentStatus === 'hidden' ||
    currentStatus === 'deleted' ||
    currentStatus === 'blocked_embed' ||
    !hasYoutubeId;
  const adStatus = unavailableAd
    ? 'done'
    : adState.videoId === videoId
      ? adState.status
      : 'loading';
  const preRollAds = adState.videoId === videoId ? adState.ads : [];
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
    completeAd,
  };
}
