
// client/src/pages/HomePage.jsx
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { translateCategoryName } from '../i18n/categoryNames';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import VideoCard from '../components/video/VideoCard.jsx';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';
import {
  getActiveCategories,
  getVideos,
  getShortsApi,
} from '../services/videoService';
import { getFeed } from '../services/feedService';
import {
  createCategoryApi,
  updateCategoryApi,
  deleteCategoryApi,
} from '../services/categoryService';

const FEED_PAGE_LIMIT = 30;

export default function HomePage({ onCategoryBarChange }) {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // זיהוי הרשאת מנהל מערכת (Admin)
  const isAdmin =
    user?.role === 'admin' ||
    (Array.isArray(user?.roles) && user.roles.includes('admin'));

  const [items, setItems] = useState([]);
  const [shortsList, setShortsList] = useState([]);
  const [shortsLoading, setShortsLoading] = useState(true);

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

  // State למודאל הוספה / עריכה של קטגוריות (למנהל)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryNameInput, setCategoryNameInput] = useState('');
  const [categoryDescInput, setCategoryDescInput] = useState('');
  const [submittingCategory, setSubmittingCategory] = useState(false);
  const [categoryModalError, setCategoryModalError] = useState('');

  const searchQuery = searchParams.get('search')?.trim() || '';
  const currentUserId = isAuthenticated && user?._id ? String(user._id) : '';
  const queryKey = `${currentUserId}|${searchQuery}|${categoryId}`;
  const activePage = pagination.key === queryKey ? pagination.page : 1;

  // 1. שליפת שורטס עבור הרצועה
  useEffect(() => {
    let isActive = true;
    const loadShorts = async () => {
      try {
        setShortsLoading(true);
        const data = await getShortsApi(12);
        if (isActive && Array.isArray(data)) {
          setShortsList(data);
        }
      } catch (err) {
        console.error('שגיאה בטעינת שורטס בדף הבית:', err);
      } finally {
        if (isActive) setShortsLoading(false);
      }
    };
    loadShorts();
    return () => {
      isActive = false;
    };
  }, []);

  // 2. טעינת קטגוריות
  useEffect(() => {
    let isActive = true;
    const loadCategories = async () => {
      try {
        const data = await getActiveCategories();
        const list = data?.categories || data;
        if (isActive && Array.isArray(list)) {
          setCategories(list);
        }
      } catch (err) {
        if (isActive) {
          setCategoryError(
            err?.response?.data?.error?.message || 'לא ניתן לטעון את הקטגוריות'
          );
        }
      }
    };
    loadCategories();
    return () => {
      isActive = false;
    };
  }, []);

  // 3. טעינת מועדפים
  useEffect(() => {
    if (authLoading || !isAuthenticated || !user?._id) return undefined;
    let isActive = true;
    const userId = String(user._id);
    const loadFavorites = async () => {
      try {
        const favorites = await getFavorites();
        if (isActive) {
          setFavoriteIds(
            favorites.map((entry) => String(entry.video?._id)).filter(Boolean)
          );
          setFavoritesForUserId(userId);
          setFavoritesError(null);
        }
      } catch (err) {
        if (isActive) {
          setFavoritesForUserId(userId);
          setFavoritesError({
            userId,
            message: getFavoriteErrorMessage(
              err,
              'לא ניתן לטעון את מצב המועדפים'
            ),
          });
        }
      }
    };
    loadFavorites();
    return () => {
      isActive = false;
    };
  }, [authLoading, isAuthenticated, user?._id]);

  // 4. טעינת סרטונים רגילים / פיד
  useEffect(() => {
    if (authLoading) return undefined;
    let isActive = true;
    const loadContent = async () => {
      try {
        setLoading(true);
        setError('');
        if (searchQuery) {
          const result = await getVideos({ search: searchQuery, categoryId });
          if (isActive) {
            setItems(Array.isArray(result) ? result : []);
            setHasMore(false);
          }
          return;
        }
        const res = await getFeed({
          categoryId: categoryId || null,
          page: activePage,
          limit: FEED_PAGE_LIMIT,
        });
        if (!isActive) return;
        const list = Array.isArray(res?.items) ? res.items : res?.data?.items || [];
        setItems((prev) => {
          if (activePage === 1) return list;
          const existingIds = new Set(
            prev.map((item) => String((item?.video || item)?._id))
          );
          const uniqueNew = list.filter(
            (item) => !existingIds.has(String((item?.video || item)?._id))
          );
          return [...prev, ...uniqueNew];
        });
        setHasMore(Boolean(res?.hasMore ?? res?.data?.hasMore));
      } catch (err) {
        if (isActive) {
          setError(
            err?.response?.data?.error?.message || 'לא ניתן לטעון את הסרטונים'
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };
    loadContent();
    return () => {
      isActive = false;
    };
  }, [authLoading, currentUserId, searchQuery, categoryId, activePage]);

  const handleSelectCategory = (catId) => {
    const nextCategoryId = catId ? String(catId) : '';
    setCategoryId(nextCategoryId);
  };

  const handleFavoriteToggle = (videoId, isFavorite) => {
    setFavoriteIds((current) =>
      isFavorite
        ? [...new Set([...current, String(videoId)])]
        : current.filter((id) => id !== String(videoId))
    );
  };

  const handleLoadMore = () => {
    setPagination({ page: activePage + 1, key: queryKey });
  };

  const handleOpenShort = (shortVideo, index) => {
    navigate('/shorts', { state: { selectedIndex: index, shortId: shortVideo._id } });
  };

  // פעולות ניהול קטגוריות למנהל
  const handleOpenAddCategoryModal = () => {
    setEditingCategory(null);
    setCategoryNameInput('');
    setCategoryDescInput('');
    setCategoryModalError('');
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategoryModal = (category, event) => {
    event.stopPropagation();
    setEditingCategory(category);
    setCategoryNameInput(category.name);
    setCategoryDescInput(category.description || '');
    setCategoryModalError('');
    setIsCategoryModalOpen(true);
  };

  const handleDeleteCategory = async (catId, catName, event) => {
    event.stopPropagation();
    if (!window.confirm(t('categoryModal.deleteConfirm', { name: catName }))) return;
    try {
      await deleteCategoryApi(catId);
      setCategories((prev) => prev.filter((c) => String(c._id) !== String(catId)));
      if (categoryId === String(catId)) {
        handleSelectCategory('');
      }
    } catch (err) {
      alert(err?.response?.data?.error?.message || t('categoryModal.deleteError'));
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!categoryNameInput.trim()) {
      setCategoryModalError(t('categoryModal.nameRequired'));
      return;
    }
    try {
      setSubmittingCategory(true);
      setCategoryModalError('');
      if (editingCategory) {
        const updated = await updateCategoryApi(editingCategory._id, {
          name: categoryNameInput.trim(),
          description: categoryDescInput.trim(),
        });
        setCategories((prev) =>
          prev.map((c) => (c._id === editingCategory._id ? updated : c))
        );
      } else {
        const created = await createCategoryApi({
          name: categoryNameInput.trim(),
          description: categoryDescInput.trim(),
        });
        setCategories((prev) => [...prev, created]);
      }
      setIsCategoryModalOpen(false);
    } catch (err) {
      setCategoryModalError(
        err?.response?.data?.error?.message || t('categoryModal.saveError')
      );
    } finally {
      setSubmittingCategory(false);
    }
  };

  const hasFilters = Boolean(searchQuery || categoryId);
  const favoritesMessage =
    favoriteActionError ||
    (favoritesError?.userId === String(user?._id)
      ? favoritesError.message
      : '');

  // חלוקת הסרטונים: 6 הראשונים (2 שורות בגריד של 3) והיתר
  const firstChunk = items.slice(0, 6);
  const remainingChunk = items.slice(6);

  return (
    <main
      dir={i18n.language === 'en' ? 'ltr' : 'rtl'}
      className="mx-auto min-h-screen max-w-7xl px-4 pb-16 pt-5 sm:px-7 sm:pt-8 lg:px-10"
    >
      <div className="mb-8 flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white/80 p-2 shadow-sm shadow-slate-900/[0.025] backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/70 sm:mb-10 sm:rounded-full sm:p-2">
        <div className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto px-1 py-0.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleSelectCategory('')}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81B45] ${
              !categoryId
                ? 'bg-[#D81B45] text-white shadow-sm shadow-rose-900/15 hover:bg-[#B01235]'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            {t('feed.all')}
          </button>

          {categories.map((category) => {
            const id = String(category._id || category.id);
            const isActive = categoryId === id;
            return (
              <div
                key={id}
                className={`group inline-flex shrink-0 items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold transition duration-200 ${
                  isActive
                    ? 'bg-[#D81B45] text-white shadow-sm shadow-rose-900/15 hover:bg-[#B01235]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectCategory(id)}
                  className="outline-none focus-visible:underline"
                >
                  {translateCategoryName(category.name, i18n.language)}
                </button>

                {isAdmin && (
                  <div className="mr-1.5 flex items-center gap-1 border-r border-current/20 pr-1.5">
                    <button
                      type="button"
                      onClick={(e) => handleOpenEditCategoryModal(category, e)}
                      title={t('categoryModal.editCategory')}
                      className="rounded-full px-1 text-xs opacity-75 transition hover:opacity-100"
                    >
                      ✏️
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteCategory(id, category.name, e)}
                      title={t('categoryModal.deleteCategory')}
                      className="rounded-full px-1 text-xs opacity-75 transition hover:opacity-100"
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={handleOpenAddCategoryModal}
            className="shrink-0 rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
          >
            + {t('feed.addCategory')}
          </button>
        )}
      </div>

      {categoryError && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {categoryError}
        </p>
      )}

      {favoritesMessage && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {favoritesMessage}
        </p>
      )}

      {loading && activePage === 1 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-video w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
              <div className="mx-2 mt-4 h-4 w-4/5 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="mx-2 mb-2 mt-3 h-3 w-1/2 rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : error && activePage === 1 ? (
        <p role="alert" className="py-12 text-center text-red-600">
          {error}
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white px-6 py-16 text-center text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 sm:py-20">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-[#D81B45] dark:bg-rose-500/10 dark:text-rose-300">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </span>
          <p className="text-sm font-medium">
            {hasFilters
              ? t('feed.noResults')
              : t('feed.noVideos')}
          </p>
        </div>
      ) : (
        <>
          {/* 📌 2 שורות ראשונות של סרטונים רגילים */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {firstChunk.map((entry, idx) => {
              const video = entry?.video || entry;
              if (!video?._id) return null;
              return (
                <VideoCard
                  key={video._id || idx}
                  video={video}
                  showViews
                  isFavorite={
                    isAuthenticated &&
                    favoritesForUserId === String(user?._id) &&
                    favoriteIds.includes(String(video._id))
                  }
                  favoriteDisabled={
                    authLoading ||
                    (isAuthenticated &&
                      favoritesForUserId !== String(user?._id))
                  }
                  favoriteClassName="absolute left-2 top-2"
                  onFavoriteToggle={(nextIsFavorite) =>
                    handleFavoriteToggle(video._id, nextIsFavorite)
                  }
                  onFavoriteError={setFavoriteActionError}
                />
              );
            })}
          </div>

          {/* 🎬 רצועת סרטוני SHORTS באמצע העמוד (אחרי 2 שורות) */}
          <section className="my-12 overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-slate-50 to-rose-50/70 p-5 shadow-sm shadow-slate-900/[0.025] dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/20 sm:my-14 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
              <div className="flex items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D81B45]/10 text-[#D81B45] dark:bg-rose-500/15 dark:text-rose-300">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </span>
                <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white sm:text-xl">
                  SHORTS
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/shorts')}
                className="rounded-full px-3 py-2 text-xs font-semibold text-[#D81B45] transition hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81B45] dark:text-rose-300 dark:hover:bg-rose-500/10"
              >
                {t('nav.showAll')}
                <span aria-hidden="true" className="ms-1">←</span>
              </button>
            </div>

            {shortsLoading ? (
              <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-72 w-40 shrink-0 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : shortsList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300/80 bg-white/60 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-950/30 dark:text-slate-400">
                {t('feed.noShorts')}
              </div>
            ) : (
              <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
                {shortsList.map((short, idx) => (
                  <button
                    key={short._id || idx}
                    type="button"
                    onClick={() => handleOpenShort(short, idx)}
                    className="group relative h-72 w-40 shrink-0 overflow-hidden rounded-3xl bg-slate-950 text-right shadow-md shadow-slate-900/10 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D81B45] sm:h-80 sm:w-44"
                  >
                    <img
                      src={short.thumbnailUrl}
                      alt={short.title}
                      className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                    />
                    <span aria-hidden="true" className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-md">
                      <svg className="ms-0.5 h-3.5 w-3.5" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M4.5 2.9a.75.75 0 0 1 1.13-.65l7.08 4.1a.75.75 0 0 1 0 1.3l-7.08 4.1a.75.75 0 0 1-1.13-.65V2.9Z" />
                      </svg>
                    </span>
                    <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/90 via-black/20 to-transparent p-4">
                      <h3 className="line-clamp-2 text-start text-sm font-semibold leading-snug text-white">
                        {short.title}
                      </h3>
                      <p className="mt-1.5 truncate text-start text-xs text-white/70">
                        {short.channelId?.name || t('feed.channelFallback')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 📌 המשך הסרטונים הרגילים (משורה 3 והלאה) */}
          {remainingChunk.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {remainingChunk.map((entry, idx) => {
                const video = entry?.video || entry;
                if (!video?._id) return null;
                return (
                  <VideoCard
                    key={video._id || idx}
                    video={video}
                    showViews
                    isFavorite={
                      isAuthenticated &&
                      favoritesForUserId === String(user?._id) &&
                      favoriteIds.includes(String(video._id))
                    }
                    favoriteDisabled={
                      authLoading ||
                      (isAuthenticated &&
                        favoritesForUserId !== String(user?._id))
                    }
                    favoriteClassName="absolute left-2 top-2"
                    onFavoriteToggle={(nextIsFavorite) =>
                      handleFavoriteToggle(video._id, nextIsFavorite)
                    }
                    onFavoriteError={setFavoriteActionError}
                  />
                );
              })}
            </div>
          )}

          {error && activePage > 1 && (
            <p role="alert" className="mt-6 text-center text-sm text-red-600">
              {error}
            </p>
          )}

          {hasMore && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                disabled={loading}
                onClick={handleLoadMore}
                className="rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
              >
                {loading ? t('feed.loading') : t('feed.loadMore')}
              </button>
            </div>
          )}
        </>
      )}

      {/* 💡 מודאל להוספה / עריכה של קטגוריה עבור Admin */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div
            dir={i18n.language === 'en' ? 'ltr' : 'rtl'}
            className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl shadow-slate-950/15 dark:border-slate-800 dark:bg-slate-900 sm:p-7"
          >
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              {editingCategory
                ? `✏️ ${t('categoryModal.editTitle')}`
                : `➕ ${t('categoryModal.addTitle')}`}
            </h3>

            {categoryModalError && (
              <div className="mt-3 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-400">
                {categoryModalError}
              </div>
            )}

            <form onSubmit={handleSaveCategory} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('categoryModal.nameLabel')} *
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('categoryModal.namePlaceholder')}
                  value={categoryNameInput}
                  onChange={(e) => setCategoryNameInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('categoryModal.descriptionLabel')}
                </label>
                <textarea
                  rows={3}
                  placeholder={t('categoryModal.descriptionPlaceholder')}
                  value={categoryDescInput}
                  onChange={(e) => setCategoryDescInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t('categoryModal.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submittingCategory}
                  className="rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50 transition"
                >
                  {submittingCategory
                    ? t('categoryModal.saving')
                    : editingCategory
                      ? t('categoryModal.update')
                      : t('categoryModal.create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}