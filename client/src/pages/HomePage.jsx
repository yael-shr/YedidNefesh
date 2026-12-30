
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
      className="mx-auto min-h-screen max-w-6xl p-4 sm:p-8"
    >
      {/* 📌 פס הקטגוריות בלבד בראש העמוד */}
      <div className="mb-6 flex items-center justify-between gap-2 overflow-x-auto pb-2">
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar ">
          <button
            type="button"
            onClick={() => handleSelectCategory('')}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              !categoryId
                ? 'bg-[#D81B45] text-white hover:bg-[#B01235] dark:bg-[#D81B45] dark:text-white dark:hover:bg-[#B01235]'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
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
                className={`group inline-flex shrink-0 items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#D81B45] text-white hover:bg-[#B01235] dark:bg-[#D81B45] dark:text-white dark:hover:bg-[#B01235]'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectCategory(id)}
                  className="outline-none"
                >
                  {translateCategoryName(category.name, i18n.language)}
                </button>

                {isAdmin && (
                  <div className="mr-1.5 flex items-center gap-1 border-r border-slate-400/40 pr-1.5">
                    <button
                      type="button"
                      onClick={(e) => handleOpenEditCategoryModal(category, e)}
                      title={t('categoryModal.editCategory')}
                      className="text-xs hover:text-amber-400 transition"
                    >
                      ✏️
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteCategory(id, category.name, e)}
                      title={t('categoryModal.deleteCategory')}
                      className="text-xs hover:text-red-400 transition"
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
            className="shrink-0 rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold text-white shadow hover:bg-red-700 transition"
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
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-video w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="mt-3 h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-2 h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : error && activePage === 1 ? (
        <p role="alert" className="py-12 text-center text-red-600">
          {error}
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600 dark:border-slate-800 dark:bg-slate-900">
          <p>
            {hasFilters
              ? t('feed.noResults')
              : t('feed.noVideos')}
          </p>
        </div>
      ) : (
        <>
          {/* 📌 2 שורות ראשונות של סרטונים רגילים */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
          <section className="my-10 border-y border-slate-200/80 py-6 dark:border-slate-800">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600/10 text-red-600 dark:bg-red-500/20 dark:text-red-400">
                  🎬
                </span>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white uppercase">
                  SHORTS
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/shorts')}
                className="text-xs font-bold text-red-600 hover:underline dark:text-red-400"
              >
                {t('nav.showAll')} ←
              </button>
            </div>

            {shortsLoading ? (
              <div className="flex gap-4 overflow-x-auto pb-4">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-64 w-36 shrink-0 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : shortsList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
                {t('feed.noShorts')}
              </div>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
                {shortsList.map((short, idx) => (
                  <button
                    key={short._id || idx}
                    type="button"
                    onClick={() => handleOpenShort(short, idx)}
                    className="group relative h-64 w-36 shrink-0 overflow-hidden rounded-2xl bg-black text-right shadow-md transition transform hover:-translate-y-1 hover:shadow-xl focus:outline-none"
                  >
                    <img
                      src={short.thumbnailUrl}
                      alt={short.title}
                      className="h-full w-full object-cover transition opacity-90 group-hover:opacity-100 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent p-3 flex flex-col justify-end">
                      <h3 className="text-xs font-bold text-white line-clamp-2 leading-snug">
                        {short.title}
                      </h3>
                      <p className="mt-1 text-[10px] text-slate-300 truncate">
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
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-800 dark:hover:bg-slate-700"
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
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 dark:border-slate-800 dark:bg-slate-900"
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