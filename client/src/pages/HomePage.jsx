import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import VideoCard from '../components/video/VideoCard';
import CategoryModal from '../components/common/CategoryModal';
import { useHomeFeed } from '../hooks/useHomeFeed';
import {
  createCategoryApi,
  updateCategoryApi,
  deleteCategoryApi,
} from '../services/categoryService';

export default function HomePage({ onCategoryBarChange }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('search')?.trim() || '';
  const currentUserId =
    isAuthenticated && user?._id ? String(user._id) : '';
  const isAdmin =
    user?.role === 'admin' ||
    (Array.isArray(user?.roles) && user.roles.includes('admin'));

  const {
    items,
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
  } = useHomeFeed({
    authLoading,
    isAuthenticated,
    currentUserId,
    searchQuery,
  });

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const [submittingCategory, setSubmittingCategory] = useState(false);
  const [categoryModalError, setCategoryModalError] = useState('');

  const openAddCategory = useCallback(() => {
    setEditingCategory(null);
    setCategoryName('');
    setCategoryDescription('');
    setCategoryModalError('');
    setIsCategoryModalOpen(true);
  }, []);

  const openEditCategory = useCallback((category, event) => {
    event.stopPropagation();
    setEditingCategory(category);
    setCategoryName(category.name);
    setCategoryDescription(category.description || '');
    setCategoryModalError('');
    setIsCategoryModalOpen(true);
  }, []);

  const deleteCategory = useCallback(
    async (deletedCategoryId, categoryName, event) => {
      event.stopPropagation();
      if (!window.confirm(`האם למחוק את הקטגוריה "${categoryName}"?`)) return;

      try {
        await deleteCategoryApi(deletedCategoryId);
        setCategories((current) =>
          current.filter((category) =>
            String(category._id) !== String(deletedCategoryId)
          )
        );
        if (categoryId === String(deletedCategoryId)) selectCategory('');
      } catch (err) {
        alert(err?.response?.data?.error?.message || 'שגיאה במחיקת הקטגוריה');
      }
    },
    [categoryId, selectCategory, setCategories]
  );

  const saveCategory = async (event) => {
    event.preventDefault();
    if (!categoryName.trim()) {
      setCategoryModalError('שם הקטגוריה הוא שדה חובה');
      return;
    }

    try {
      setSubmittingCategory(true);
      setCategoryModalError('');

      if (editingCategory) {
        const updated = await updateCategoryApi(editingCategory._id, {
          name: categoryName.trim(),
          description: categoryDescription.trim(),
        });
        setCategories((current) =>
          current.map((category) =>
            category._id === editingCategory._id ? updated : category
          )
        );
      } else {
        const created = await createCategoryApi({
          name: categoryName.trim(),
          description: categoryDescription.trim(),
        });
        setCategories((current) => [...current, created]);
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
        className="flex flex-nowrap items-center gap-2 overflow-x-auto px-4 py-2.5"
      >
        <button
          type="button"
          onClick={() => selectCategory('')}
          className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ${
            !categoryId
              ? 'bg-[#D81B45] text-white'
              : 'border border-stone-200 bg-white text-[#0F172A] hover:bg-stone-50 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:hover:bg-[#1E293B]'
          }`}
        >
          הכל
        </button>
        {categories.map((category) => {
          const id = String(category._id || category.id);
          const active = categoryId === id;

          return (
            <div
              key={id}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-4 py-1.5 ${
                active
                  ? 'bg-[#D81B45] text-white'
                  : 'border border-stone-200 bg-white text-[#0F172A] hover:bg-stone-50 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:hover:bg-[#1E293B]'
              }`}
            >
              <button type="button" onClick={() => selectCategory(id)}>
                {category.name}
              </button>
              {isAdmin && (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={(event) => openEditCategory(category, event)}
                    title="ערוך קטגוריה"
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    onClick={(event) => deleteCategory(id, category.name, event)}
                    title="מחק קטגוריה"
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
            onClick={openAddCategory}
            className="shrink-0 rounded-full bg-[#D81B45] px-4 py-1.5 text-xs font-semibold text-white"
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
      selectCategory,
      openAddCategory,
      openEditCategory,
      deleteCategory,
    ]
  );

  useEffect(() => {
    onCategoryBarChange?.(categoryBar);
  }, [categoryBar, onCategoryBarChange]);

  useEffect(
    () => () => onCategoryBarChange?.(null),
    [onCategoryBarChange]
  );

  const favoritesMessage =
    favoriteActionError ||
    (favoritesError?.userId === currentUserId
      ? favoritesError.message
      : '');

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-[1440px] py-2">
      {categoryError && <AlertMessage>{categoryError}</AlertMessage>}
      {favoritesMessage && <AlertMessage>{favoritesMessage}</AlertMessage>}

      {loading && activePage === 1 ? (
        <FeedLoading />
      ) : error && activePage === 1 ? (
        <AlertMessage>{error}</AlertMessage>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-12 text-center">
          {searchQuery || categoryId
            ? 'לא נמצאו סרטונים התואמים לחיפוש או לקטגוריה.'
            : 'עדיין לא פורסמו סרטונים.'}
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((entry, index) => {
              const video = entry?.video || entry;
              if (!video?._id) return null;

              return (
                <VideoCard
                  key={video._id || index}
                  video={video}
                  showViews
                  isFavorite={
                    isAuthenticated &&
                    favoritesForUserId === currentUserId &&
                    favoriteIds.includes(String(video._id))
                  }
                  favoriteDisabled={
                    authLoading ||
                    (isAuthenticated &&
                      favoritesForUserId !== currentUserId)
                  }
                  favoriteClassName="absolute left-2.5 top-2.5"
                  onFavoriteToggle={(nextFavorite) =>
                    toggleFavorite(video._id, nextFavorite)
                  }
                  onFavoriteError={setFavoriteActionError}
                />
              );
            })}
          </div>

          {error && activePage > 1 && (
            <AlertMessage>{error}</AlertMessage>
          )}
          {hasMore && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                disabled={loading}
                onClick={loadMore}
                className="rounded-full bg-[#D81B45] px-7 py-2.5 text-sm font-semibold text-white"
              >
                {loading ? 'טוען...' : 'טען עוד'}
              </button>
            </div>
          )}
        </>
      )}

      {isCategoryModalOpen && (
        <CategoryModal
          editingCategory={editingCategory}
          name={categoryName}
          description={categoryDescription}
          error={categoryModalError}
          submitting={submittingCategory}
          onNameChange={setCategoryName}
          onDescriptionChange={setCategoryDescription}
          onSubmit={saveCategory}
          onClose={() => setIsCategoryModalOpen(false)}
        />
      )}
    </main>
  );
}

function AlertMessage({ children }) {
  return (
    <p
      role="alert"
      className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {children}
    </p>
  );
}

function FeedLoading() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-2.5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]"
        >
          <div className="aspect-video rounded-xl bg-stone-100 dark:bg-[#0F1629]" />
          <div className="mt-3 h-4 w-4/5 rounded-full bg-stone-200 dark:bg-[#1E293B]" />
        </div>
      ))}
    </div>
  );
}
