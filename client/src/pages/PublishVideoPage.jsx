import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { publishVideo, getActiveCategories } from '../services/videoService';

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
      setError('יש להזין קישור YouTube תקין');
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
        err.response?.data?.error?.message || 'אירעה שגיאה בפרסום הסרטון'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl pb-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-6 border-b border-slate-100 pb-4 dark:border-slate-800">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            פרסום סרטון חדש לערוץ
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            הדביקי קישור לסרטון YouTube ציבורי או לא-רשום (Unlisted) לצורך אימות והטמעה בערוץ.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="publish-youtubeUrl"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              קישור YouTube *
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
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-left text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
            />
          </div>

          {/* תצוגה מקדימה של ה-Thumbnail */}
          {previewVideoId && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
              <img
                src={`https://img.youtube.com/vi/${previewVideoId}/hqdefault.jpg`}
                alt="תצוגה מקדימה של הסרטון"
                className="mx-auto aspect-video max-h-64 w-full object-cover"
              />
              <div
                className="bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 dark:bg-slate-950"
                dir="ltr"
              >
                Video ID: {previewVideoId}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="publish-title"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              כותרת הסרטון *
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
              placeholder="לדוגמה: שיעור שבועי בפרשת השבוע"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="publish-categoryId"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                קטגוריה *
              </label>
              <select
                id="publish-categoryId"
                name="categoryId"
                value={formData.categoryId}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="publish-tagsText"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                תגיות (מופרדות בפסיק)
              </label>
              <input
                id="publish-tagsText"
                type="text"
                name="tagsText"
                value={formData.tagsText}
                onChange={handleChange}
                placeholder="אמונה, פרשת שבוע, חיזוק"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="publish-description"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
              תיאור הסרטון
            </label>
            <textarea
              id="publish-description"
              name="description"
              rows={4}
              maxLength={2000}
              value={formData.description}
              onChange={handleChange}
              placeholder="תקציר השיעור או ההרצאה..."
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              סטטוס פרסום
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800">
                <input
                  type="radio"
                  name="status"
                  value="published"
                  checked={formData.status === 'published'}
                  onChange={handleChange}
                  className="accent-amber-600"
                />
                <span>מפורסם (published)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800">
                <input
                  type="radio"
                  name="status"
                  value="draft"
                  checked={formData.status === 'draft'}
                  onChange={handleChange}
                  className="accent-amber-600"
                />
                <span>טיוטה (draft)</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-full bg-slate-100 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full border border-slate-900 bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-300 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"            >
              {loading ? 'מאמת ומפרסם...' : 'פרסם סרטון'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}