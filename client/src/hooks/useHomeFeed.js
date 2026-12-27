import { useCallback, useEffect, useState } from 'react';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';
import { getActiveCategories, getVideos } from '../services/videoService';
import { getFeed } from '../services/feedService';

const FEED_PAGE_LIMIT = 30;

export function useHomeFeed({
  authLoading,
  isAuthenticated,
  currentUserId,
  searchQuery,
}) {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [favoritesForUserId, setFavoritesForUserId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [pagination, setPagination] = useState({ page: 1, key: '' });
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [favoritesError, setFavoritesError] = useState(null);
  const [favoriteActionError, setFavoriteActionError] = useState('');

  const queryKey = `${currentUserId}|${searchQuery}|${categoryId}`;
  const activePage = pagination.key === queryKey ? pagination.page : 1;

  useEffect(() => {
    let active = true;

    getActiveCategories()
      .then((data) => {
        if (!active) return;
        const list = data?.categories || data;
        if (Array.isArray(list)) setCategories(list);
      })
      .catch((err) => {
        if (!active) return;
        setCategoryError(
          err?.response?.data?.error?.message ||
            'לא ניתן לטעון את הקטגוריות'
        );
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !currentUserId) return undefined;

    let active = true;
    getFavorites()
      .then((favorites) => {
        if (!active) return;
        setFavoriteIds(
          favorites
            .map((entry) => String(entry.video?._id))
            .filter(Boolean)
        );
        setFavoritesForUserId(currentUserId);
        setFavoritesError(null);
      })
      .catch((err) => {
        if (!active) return;
        setFavoritesForUserId(currentUserId);
        setFavoritesError({
          userId: currentUserId,
          message: getFavoriteErrorMessage(
            err,
            'לא ניתן לטעון את מצב המועדפים'
          ),
        });
      });

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, currentUserId]);

  useEffect(() => {
    if (authLoading) return undefined;

    let active = true;
    const loadContent = async () => {
      try {
        setLoading(true);
        setError('');

        if (searchQuery) {
          const result = await getVideos({ search: searchQuery, categoryId });
          if (active) {
            setItems(Array.isArray(result) ? result : []);
            setHasMore(false);
          }
          return;
        }

        const response = await getFeed({
          categoryId: categoryId || null,
          page: activePage,
          limit: FEED_PAGE_LIMIT,
        });
        if (!active) return;

        const list =
          Array.isArray(response?.items)
            ? response.items
            : response?.data?.items || [];

        setItems((previous) => {
          if (activePage === 1) return list;
          const existingIds = new Set(
            previous.map((item) => String((item?.video || item)?._id))
          );
          const uniqueItems = list.filter(
            (item) => !existingIds.has(String((item?.video || item)?._id))
          );
          return [...previous, ...uniqueItems];
        });
        setHasMore(Boolean(response?.hasMore ?? response?.data?.hasMore));
        setPagination(() => ({
          page: activePage,
          key: queryKey,
        }));
      } catch (err) {
        if (active) {
          setError(
            err?.response?.data?.error?.message ||
              'לא ניתן לטעון את הסרטונים'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadContent();
    return () => {
      active = false;
    };
  }, [authLoading, currentUserId, searchQuery, categoryId, activePage, queryKey]);

  const selectCategory = useCallback((selectedCategoryId) => {
    setCategoryId(selectedCategoryId ? String(selectedCategoryId) : '');
  }, []);

  const toggleFavorite = useCallback((videoId, isFavorite) => {
    setFavoriteIds((current) =>
      isFavorite
        ? [...new Set([...current, String(videoId)])]
        : current.filter((id) => id !== String(videoId))
    );
  }, []);

  const loadMore = useCallback(() => {
    setPagination({ page: activePage + 1, key: queryKey });
  }, [activePage, queryKey]);

  return {
    items,
    setItems,
    categories,
    setCategories,
    favoriteIds,
    favoritesForUserId,
    categoryId,
    selectCategory,
    activePage,
    hasMore,
    loading,
    error,
    categoryError,
    favoritesError,
    favoriteActionError,
    setFavoriteActionError,
    toggleFavorite,
    loadMore,
  };
}
