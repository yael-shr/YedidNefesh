import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import VideoCard from '../components/VideoCard';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';
import { getActiveCategories, getVideos } from '../services/videoService';
import { getFeed } from '../services/feedService';
import {
  createCategoryApi,
  updateCategoryApi,
  deleteCategoryApi,
} from '../services/categoryService';

const FEED_PAGE_LIMIT = 30;

export default function HomePage({ onCategoryBarChange }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();

  // 💡 זיהוי הרשאת מנהל מערכת (Admin)
  const isAdmin =
    user?.role === 'admin' ||
    (Array.isArray(user?.roles) && user.roles.includes('admin'));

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

  // 💡 State למודאל הוספה / עריכה של קטגוריות (Admin)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryNameInput, setCategoryNameInput] = useState('');
  const [categoryDescInput, setCategoryDescInput] = useState('');
  const [submittingCategory, setSubmittingCategory] = useState(false);
  const [categoryModalError, setCategoryModalError] = useState('');

  // שליפת מילת החיפוש מה-URL (מ-dev)
  const searchQuery = searchParams.get('search')?.trim() || '';
  const currentUserId = isAuthenticated && user?._id ? String(user._id) : '';
  const queryKey = `${currentUserId}|${searchQuery}|${categoryId}`;
  const activePage = pagination.key === queryKey ? pagination.page : 1;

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
        const list =
          Array.isArray(res?.items) ? res.items : res?.data?.items || [];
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

  const handleSelectCategory = useCallback((selectedCatId) => {
    const nextCategoryId = selectedCatId ? String(selectedCatId) : '';
    setCategoryId(nextCategoryId);
  }, []);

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

  // 💡 פעולות ניהול קטגוריות עבור Admin
  const handleOpenAddCategoryModal = () => {
    setEditingCategory(null);
    setCategoryNameInput('');
    setCategoryDescInput('');
    setCategoryModalError('');
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategoryModal = useCallback((category, event) => {
    event.stopPropagation();
    setEditingCategory(category);
    setCategoryNameInput(category.name);
    setCategoryDescInput(category.description || '');
    setCategoryModalError('');
    setIsCategoryModalOpen(true);
  }, []);

  const handleDeleteCategory = useCallback(
    async (catId, categoryName, event) => {
      event.stopPropagation();
      if (
        !window.confirm(
          `האם את בטוחה שברצונך למחוק את הקטגוריה "${categoryName}"?`
        )
      ) {
        return;
      }

      try {
        await deleteCategoryApi(catId);
        setCategories((prev) =>
          prev.filter((c) => String(c._id) !== String(catId))
        );
        if (categoryId === String(catId)) {
          handleSelectCategory('');
        }
      } catch (err) {
        alert(
          err?.response?.data?.error?.message || 'שגיאה במחיקת הקטגוריה'
        );
      }
    },
    [categoryId, handleSelectCategory]
  );

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!categoryNameInput.trim()) {
      setCategoryModalError('שם הקטגוריה הוא שדה חובה');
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
        err?.response?.data?.error?.message || 'שגיאה בשמירת הקטגוריה'
      );
    } finally {
      setSubmittingCategory(false);
    }
  };

  const categoryBar = useMemo(
    () => (
      <div
        dir="rtl"
        className="flex flex-nowrap items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          onClick={() => handleSelectCategory('')}
          className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition ${
            !categoryId
              ? 'bg-[#D81B45] text-white shadow-sm shadow-[#D81B45]/25'
              : 'border border-stone-200/80 bg-white text-[#0F172A] hover:bg-stone-100 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8] dark:hover:border-slate-700 dark:hover:bg-[#1D2840] dark:hover:text-white'
          }`}
        >
          הכל
        </button>

        {categories.map((category) => {
          const id = String(category._id || category.id);
          const isActive = categoryId === id;

          return (
            <div
              key={id}
              className={`group inline-flex shrink-0 items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#D81B45] text-white shadow-sm shadow-[#D81B45]/25'
                  : 'border border-stone-200/80 bg-white text-[#0F172A] hover:bg-stone-100 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8] dark:hover:border-slate-700 dark:hover:bg-[#1D2840] dark:hover:text-white'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectCategory(id)}
                className="whitespace-nowrap outline-none"
              >
                {category.name}
              </button>

              {/* 💡 כפתורי עריכה ומחיקה למנהל בלבד */}
              {isAdmin && (
                <div className="mr-1.5 flex items-center gap-1 border-r border-current/20 pr-1.5">
                  <button
                    type="button"
                    onClick={(e) => handleOpenEditCategoryModal(category, e)}
                    title="ערוך קטגוריה"
                    className="text-xs transition hover:text-amber-400"
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteCategory(id, category.name, e)}
                    title="מחק קטגוריה"
                    className="text-xs transition hover:text-rose-300"
                  >
                    🗑️
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {isAdmin && (
          <button
            type="button"
            onClick={handleOpenAddCategoryModal}
            className="shrink-0 whitespace-nowrap rounded-full bg-[#D81B45] px-4 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
          >
            + הוסף קטגוריה
          </button>
        )}
      </div>
    ),
    [
      categories,
      categoryId,
      isAdmin,
      handleSelectCategory,
      handleOpenEditCategoryModal,
      handleDeleteCategory,
    ]
  );

  useEffect(() => {
    onCategoryBarChange?.(categoryBar);
  }, [categoryBar, onCategoryBarChange]);

  useEffect(
    () => () => {
      onCategoryBarChange?.(null);
    },
    [onCategoryBarChange]
  );

  const hasFilters = Boolean(searchQuery || categoryId);
  const favoritesMessage =
    favoriteActionError ||
    (favoritesError?.userId === String(user?._id)
      ? favoritesError.message
      : '');

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-[1440px] py-2">
      {categoryError && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300"
        >
          {categoryError}
        </p>
      )}

      {favoritesMessage && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300"
        >
          {favoritesMessage}
        </p>
      )}

      {/* פיד הסרטונים */}
      {loading && activePage === 1 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-2.5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]"
            >
              <div className="aspect-video w-full rounded-xl bg-stone-200/80 dark:bg-slate-800/70" />
              <div className="mt-3 h-4 w-4/5 rounded-full bg-stone-200/80 dark:bg-slate-800/70" />
              <div className="mt-2 h-3 w-1/2 rounded-full bg-stone-200/80 dark:bg-slate-800/70" />
            </div>
          ))}
        </div>
      ) : error && activePage === 1 ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 py-12 text-center text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300"
        >
          {error}
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-[#475569] shadow-sm dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8]">
          <p>
            {hasFilters
              ? 'לא נמצאו סרטונים התואמים לחיפוש או לקטגוריה שנבחרו.'
              : 'עדיין לא פורסמו סרטונים.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((entry, idx) => {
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
                  favoriteClassName="absolute left-2.5 top-2.5"
                  onFavoriteToggle={(nextIsFavorite) =>
                    handleFavoriteToggle(video._id, nextIsFavorite)
                  }
                  onFavoriteError={setFavoriteActionError}
                />
              );
            })}
          </div>

          {error && activePage > 1 && (
            <p role="alert" className="mt-6 text-center text-sm text-red-600 dark:text-rose-400">
              {error}
            </p>
          )}

          {hasMore && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                disabled={loading}
                onClick={handleLoadMore}
                className="rounded-full bg-[#D81B45] px-7 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-60"
              >
                {loading ? 'טוען...' : 'טען עוד'}
              </button>
            </div>
          )}
        </>
      )}

      {/* 💡 מודאל להוספה / עריכה של קטגוריה (Admin) */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="dir-rtl w-full max-w-md rounded-2xl border border-stone-200/80 bg-white p-6 shadow-2xl dark:border-slate-800/80 dark:bg-[#161F33]">
            <h3 className="text-xl font-bold text-[#0F172A] dark:text-white">
              {editingCategory ? '✏️ עריכת קטגוריה' : '➕ הוספת קטגוריה חדשה'}
            </h3>

            {categoryModalError && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300">
                {categoryModalError}
              </div>
            )}

            <form onSubmit={handleSaveCategory} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                  שם הקטגוריה *
                </label>
                <input
                  type="text"
                  required
                  placeholder="לדוגמה: שיעורי עיון, מחשבה, הלכה..."
                  value={categoryNameInput}
                  onChange={(e) => setCategoryNameInput(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                  תיאור (אופציונלי)
                </label>
                <textarea
                  rows={3}
                  placeholder="תיאור קצר על סוג התוכן..."
                  value={categoryDescInput}
                  onChange={(e) => setCategoryDescInput(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-[#475569] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={submittingCategory}
                  className="rounded-full bg-[#D81B45] px-5 py-2 text-xs font-bold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-50"
                >
                  {submittingCategory
                    ? 'שומר...'
                    : editingCategory
                      ? 'עדכן'
                      : 'צור קטגוריה'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}