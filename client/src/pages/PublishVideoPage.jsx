import { useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { publishVideo, getActiveCategories } from '../services/videoService';
import { translateCategoryName } from '../i18n/categoryNames';

const FALLBACK_CATEGORIES = [
  { _id: '65f1a2b3c4d5e6f7a8b9c011', name: 'פרשת שבוע' },
  { _id: '65f1a2b3c4d5e6f7a8b9c012', name: 'הלכה' },
  { _id: '65f1a2b3c4d5e6f7a8b9c013', name: 'חיזוק ואמונה' },
  { _id: '65f1a2b3c4d5e6f7a8b9c014', name: 'מחשבה ומוסר' },
];

const extractYoutubeId = (url) => {
  if (!url) return null;
  const regex =
    /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = url.trim().match(regex);
  return match ? match[1] : null;
};

export default function PublishVideoPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [formData, setFormData] = useState({
    youtubeUrl: '',
    title: '',
    categoryId: FALLBACK_CATEGORIES[0]._id,
    description: '',
    tagsText: '',
    status: 'published',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadCategories = async () => {
      try {
        const data = await getActiveCategories();
        const list = data?.categories || data;
        if (isMounted && Array.isArray(list) && list.length > 0) {
          setCategories(list);
          setFormData((prev) => ({ ...prev, categoryId: list[0]._id }));
        }
      } catch {
        // שימוש בקטגוריות גיבוי עד למיזוג נתיב הקטגוריות
      }
    };

    loadCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  const previewVideoId = useMemo(
    () => extractYoutubeId(formData.youtubeUrl),
    [formData.youtubeUrl]
  );

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!previewVideoId) {
      setError(i18n.language === 'en'
        ? 'Please enter a valid YouTube URL'
        : 'יש להזין קישור YouTube תקין');
      return;
    }

    setLoading(true);
    try {
      const tags = formData.tagsText
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);

      const { video } = await publishVideo({
        youtubeUrl: formData.youtubeUrl.trim(),
        title: formData.title.trim(),
        categoryId: formData.categoryId,
        description: formData.description.trim(),
        tags,
        status: formData.status,
      });

      navigate(`/channel/${video.channelId}`);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          (i18n.language === 'en'
            ? 'An error occurred while publishing'
            : 'אירעה שגיאה בפרסום הסרטון')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl pb-12">
      <div className="mb-6 border-b border-stone-200/80 pb-4 dark:border-slate-800/60">
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-full bg-[#D81B45]" />
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-3xl">
            {t('publish.title')}
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-[#475569] dark:text-[#94A3B8]">
          {i18n.language === 'en'
            ? 'Paste a public or unlisted YouTube video URL for verification and channel embedding.'
            : 'הדביקי קישור לסרטון YouTube ציבורי או לא-רשום (Unlisted) לצורך אימות והטמעה בערוץ.'}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm transition-colors dark:border-slate-800/60 dark:bg-[#161F33] sm:p-8 lg:col-span-3"
        >
          <div>
            <label
              htmlFor="publish-youtubeUrl"
              className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-200"
            >
              {t('publish.youtubeUrl')} *
            </label>
            <input
              id="publish-youtubeUrl"
              type="url"
              name="youtubeUrl"
              required
              dir="ltr"
              value={formData.youtubeUrl}
              onChange={handleChange}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-left text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div>
            <label
              htmlFor="publish-title"
              className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-200"
            >
              {t('publish.videoTitle')} *
            </label>
            <input
              id="publish-title"
              type="text"
              name="title"
              required
              minLength={3}
              maxLength={100}
              value={formData.title}
              onChange={handleChange}
              placeholder={i18n.language === 'en'
                ? 'Example: Weekly Torah portion lecture'
                : 'לדוגמה: שיעור שבועי בפרשת השבוע'}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="publish-categoryId"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-200"
              >
                {t('publish.category')} *
              </label>
              <select
                id="publish-categoryId"
                name="categoryId"
                value={formData.categoryId}
                onChange={handleChange}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
              >
                {categories.map((cat) => (
                  <option
                    key={cat._id}
                    value={cat._id}
                    className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white"
                  >
                    {translateCategoryName(cat.name, i18n.language)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="publish-tagsText"
                className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-200"
              >
                {i18n.language === 'en' ? 'Tags (comma separated)' : 'תגיות (מופרדות בפסיק)'}
              </label>
              <input
                id="publish-tagsText"
                type="text"
                name="tagsText"
                value={formData.tagsText}
                onChange={handleChange}
                placeholder={i18n.language === 'en'
                  ? 'Faith, Torah portion, inspiration'
                  : 'אמונה, פרשת שבוע, חיזוק'}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="publish-description"
              className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-200"
            >
              {t('publish.description')}
            </label>
            <textarea
              id="publish-description"
              name="description"
              rows={4}
              maxLength={2000}
              value={formData.description}
              onChange={handleChange}
              placeholder={i18n.language === 'en'
                ? 'Lecture or talk summary...'
                : 'תקציר השיעור או ההרצאה...'}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-semibold text-[#0F172A] dark:text-slate-200">
              {i18n.language === 'en' ? 'Publication status' : 'סטטוס פרסום'}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 text-sm text-[#0F172A] transition hover:border-[#D81B45]/40 hover:bg-stone-100 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-slate-200 dark:hover:border-[#D81B45]/40 dark:hover:bg-[#1D2840]">
                <input
                  type="radio"
                  name="status"
                  value="published"
                  checked={formData.status === 'published'}
                  onChange={handleChange}
                  className="accent-[#D81B45]"
                />
                <span>{i18n.language === 'en' ? 'Published' : 'מפורסם (published)'}</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 text-sm text-[#0F172A] transition hover:border-amber-400/50 hover:bg-stone-100 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-slate-200 dark:hover:border-amber-500/40 dark:hover:bg-[#1D2840]">
                <input
                  type="radio"
                  name="status"
                  value="draft"
                  checked={formData.status === 'draft'}
                  onChange={handleChange}
                  className="accent-[#D97706]"
                />
                <span>{i18n.language === 'en' ? 'Draft' : 'טיוטה (draft)'}</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-stone-200/80 pt-5 dark:border-slate-800/60">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-full border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-[#475569] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-[#D81B45] px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? t('common.saving') : t('publish.publish')}
            </button>
          </div>
        </form>

        {/* פאנל תצוגה מקדימה של הסרטון משמאל */}
        <aside className="space-y-4 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33] lg:col-span-2 lg:self-start">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
            {i18n.language === 'en' ? 'Preview' : 'תצוגה מקדימה'}
          </h2>
          {previewVideoId ? (
            <div className="overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-100 dark:border-slate-800/80 dark:bg-[#0F1629]">
              <img
                src={`https://img.youtube.com/vi/${previewVideoId}/hqdefault.jpg`}
                alt={i18n.language === 'en' ? 'Video preview' : 'תצוגה מקדימה של הסרטון'}
                className="aspect-video w-full object-cover"
              />
              <div
                className="border-t border-stone-200/70 bg-stone-50 px-4 py-2 text-xs font-medium text-[#475569] dark:border-slate-800/60 dark:bg-[#090D1A] dark:text-[#94A3B8]"
                dir="ltr"
              >
                Video ID: {previewVideoId}
              </div>
            </div>
          ) : (
            <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center text-sm text-[#64748B] dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-[#94A3B8]">
              <span className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#D81B45]/10 text-[#D81B45] dark:bg-[#D81B45]/15 dark:text-rose-400">
                ▶
              </span>
              {i18n.language === 'en'
                ? 'The preview will appear after a valid YouTube URL is pasted.'
                : 'התצוגה המקדימה תופיע כאן לאחר הדבקת קישור YouTube תקין.'}
            </div>
          )}

          <div className="space-y-2 border-t border-stone-200/70 pt-4 dark:border-slate-800/60">
            <p className="line-clamp-2 text-base font-bold text-[#0F172A] dark:text-white">
              {formData.title ||
                (i18n.language === 'en'
                  ? 'Video title will appear here'
                  : 'כותרת הסרטון תוצג כאן')}
            </p>
            {formData.tagsText && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {formData.tagsText
                  .split(',')
                  .map((tag) => tag.trim())
                  .filter(Boolean)
                  .map((tag, idx) => (
                    <span
                      key={`${tag}-${idx}`}
                      className="rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-[#B45309] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300"
                    >
                      #{tag}
                    </span>
                  ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}