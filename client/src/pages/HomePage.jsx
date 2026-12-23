import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import VideoCard from '../components/VideoCard';
import {
  getFavoriteErrorMessage,
  getFavorites,
} from '../services/favoriteService';
import { getActiveCategories, getVideos } from '../services/videoService';
import { getFeed } from '../services/feedService';
// 💡 ייבוא שירותי הניהול לקטגוריות (הוספה, עריכה, מחיקה)
import {
  createCategoryApi,
  updateCategoryApi,
  deleteCategoryApi
} from '../services/categoryService';

const FEED_PAGE_LIMIT = 30;

export default function HomePage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  
  // 💡 זיהוי הרשאת מנהל מערכת (Admin)
  const isAdmin =
    user?.role === 'admin' ||
    (Array.isArray(user?.roles) && user.roles.includes('admin'));

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [favoritesForUserId, setFavoritesForUserId] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [filters, setFilters] = useState({ search: '', categoryId: '' });
  const [pagination, setPagination] = useState({ page: 1, key: '' });
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [favoritesError, setFavoritesError] = useState(null);
  const [favoriteActionError, setFavoriteActionError] = useState('');

  // 💡 State למודאל הוספה / עריכה של קטגוריות
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null); // null = הוספה, object = עריכה
  const [categoryNameInput, setCategoryNameInput] = useState('');
  const [categoryDescInput, setCategoryDescInput] = useState('');
  const [submittingCategory, setSubmittingCategory] = useState(false);
  const [categoryModalError, setCategoryModalError] = useState('');

  const currentUserId = isAuthenticated && user?._id ? String(user._id) : '';
  const queryKey = `${currentUserId}|${filters.search}|${filters.categoryId}`;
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
        if (filters.search) {
          const result = await getVideos(filters);
          if (isActive) {
            setItems(Array.isArray(result) ? result : []);
            setHasMore(false);
          }
          return;
        }
        const res = await getFeed({
          categoryId: filters.categoryId || null,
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
  }, [authLoading, currentUserId, filters, activePage]);

  const handleSearch = (event) => {
    event.preventDefault();
    setFilters({
      search: searchInput.trim(),
      categoryId: categoryInput,
    });
  };

  const handleSelectCategory = (categoryId) => {
    const nextCategoryId = categoryId ? String(categoryId) : '';
    setCategoryInput(nextCategoryId);
    setFilters((prev) => ({
      ...prev,
      categoryId: nextCategoryId,
    }));
  };

  const clearFilters = () => {
    setSearchInput('');
    setCategoryInput('');
    setFilters({ search: '', categoryId: '' });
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

  // 💡 פעולות ניהול קטגוריות עבור Admin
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

  const handleDeleteCategory = async (categoryId, categoryName, event) => {
    event.stopPropagation();
    if (!window.confirm(`האם את בטוחה שברצונך למחוק את הקטגוריה "${categoryName}"?`)) return;

    try {
      await deleteCategoryApi(categoryId);
      setCategories((prev) => prev.filter((c) => String(c._id) !== String(categoryId)));
      if (filters.categoryId === String(categoryId)) {
        handleSelectCategory('');
      }
    } catch (err) {
      alert(err?.response?.data?.error?.message || 'שגיאה במחיקת הקטגוריה');
    }
  };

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
        // עריכה
        const updated = await updateCategoryApi(editingCategory._id, {
          name: categoryNameInput.trim(),
          description: categoryDescInput.trim(),
        });
        setCategories((prev) =>
          prev.map((c) => (c._id === editingCategory._id ? updated : c))
        );
      } else {
        // הוספה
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

  const hasFilters = Boolean(filters.search || filters.categoryId);
  const favoritesMessage =
    favoriteActionError ||
    (favoritesError?.userId === String(user?._id)
      ? favoritesError.message
      : '');

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-6xl p-4 sm:p-8">
      <header className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">סרטונים</h1>
          <p className="mt-1 text-slate-600">
            פיד מותאם אישית, חיפוש וסינון שיעורים והרצאות
          </p>
        </div>

        {/* 💡 כפתור "+ הוסף קטגוריה" – מוצג למנהל בלבד */}
        {isAdmin && (
          <button
            type="button"
            onClick={handleOpenAddCategoryModal}
            className="self-start sm:self-auto rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-red-700 transition"
          >
            + הוסף קטגוריה
          </button>
        )}
      </header>

      {/* טופס חיפוש וסינון */}
      <form
        onSubmit={handleSearch}
        className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.6fr)_auto_auto]"
      >
        <label className="sr-only" htmlFor="video-search">
          חיפוש סרטונים
        </label>
        <input
          id="video-search"
          type="search"
          maxLength={100}
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="חיפוש לפי כותרת, תיאור או תגיות"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
        />

        <label className="sr-only" htmlFor="video-category">
          סינון לפי קטגוריה
        </label>
        <select
          id="video-category"
          value={categoryInput}
          onChange={(event) => setCategoryInput(event.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
        >
          <option value="">כל הקטגוריות</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="rounded-lg bg-sky-700 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-800"
        >
          חיפוש
        </button>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ניקוי סינון
          </button>
        )}
      </form>

      {/* 💡 פס הקטגוריות (Category Bar) - מעודכן עם כפתורי עריכה/מחיקה למנהל */}
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => handleSelectCategory('')}
          className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
            !filters.categoryId
              ? 'bg-slate-900 text-white'
              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
          }`}
        >
          הכל
        </button>

        {categories.map((category) => {
          const id = String(category._id || category.id);
          const isActive = String(filters.categoryId) === id;

          return (
            <div
              key={id}
              className={`group inline-flex shrink-0 items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectCategory(id)}
                className="outline-none"
              >
                {category.name}
              </button>

              {/* 💡 כפתורי עריכה ומחיקה למנהל בלבד */}
              {isAdmin && (
                <div className="mr-1.5 flex items-center gap-1 border-r border-slate-400/40 pr-1.5">
                  <button
                    type="button"
                    onClick={(e) => handleOpenEditCategoryModal(category, e)}
                    title="ערוך קטגוריה"
                    className="text-xs hover:text-amber-400 transition"
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteCategory(id, category.name, e)}
                    title="מחק קטגוריה"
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

      {/* פיד הסרטונים */}
      {loading && activePage === 1 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white p-2"
            >
              <div className="aspect-video w-full rounded-lg bg-slate-200" />
              <div className="mt-3 h-4 w-4/5 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-1/2 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : error && activePage === 1 ? (
        <p role="alert" className="py-12 text-center text-red-600">
          {error}
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600">
          <p>
            {hasFilters
              ? 'לא נמצאו סרטונים התואמים לחיפוש או לקטגוריה שנבחרו.'
              : 'עדיין לא פורסמו סרטונים.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 font-semibold text-sky-700 hover:text-sky-900"
            >
              הצגת כל הסרטונים
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                  favoriteClassName="absolute left-2 top-2"
                  onFavoriteToggle={(nextIsFavorite) =>
                    handleFavoriteToggle(video._id, nextIsFavorite)
                  }
                  onFavoriteError={setFavoriteActionError}
                />
              );
            })}
          </div>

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
                className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {loading ? 'טוען...' : 'טען עוד'}
              </button>
            </div>
          )}
        </>
      )}

      {/* 💡 מודאל להוספה / עריכה של קטגוריה */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 dir-rtl">
            <h3 className="text-xl font-bold text-slate-900">
              {editingCategory ? '✏️ עריכת קטגוריה' : '➕ הוספת קטגוריה חדשה'}
            </h3>

            {categoryModalError && (
              <div className="mt-3 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                {categoryModalError}
              </div>
            )}

            <form onSubmit={handleSaveCategory} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  שם הקטגוריה *
                </label>
                <input
                  type="text"
                  required
                  placeholder="לדוגמה: שיעורי עיון, מחשבה, הלכה..."
                  value={categoryNameInput}
                  onChange={(e) => setCategoryNameInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-sky-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  תיאור (אופציונלי)
                </label>
                <textarea
                  rows={3}
                  placeholder="תיאור קצר על סוג התוכן..."
                  value={categoryDescInput}
                  onChange={(e) => setCategoryDescInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-sky-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={submittingCategory}
                  className="rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50 transition"
                >
                  {submittingCategory ? 'שומר...' : editingCategory ? 'עדכן' : 'צור קטגוריה'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}