import { useState, useMemo } from 'react';
import { createCampaign } from '../../services/businessService';
import {
  CARD_CLASSES,
  INPUT_CLASSES,
  LABEL_CLASSES,
  MAX_DESCRIPTION_LENGTH,
  toDateInputValue,
  isValidHttpUrl,
  getYoutubeEmbedUrl,
  extractErrorMessage,
} from './advertiserUtils';

const createInitialForm = () => {
  const today = new Date();
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);

  return {
    name: '',
    title: '',
    description: '',
    targetUrl: '',
    youtubeUrl: '',
    targetCategories: [],
    budgetTotal: '',
    startDate: toDateInputValue(today),
    endDate: toDateInputValue(nextWeek),
  };
};

export default function CreateCampaignForm({
  categories,
  categoriesError,
  onCreated,
  onCancel,
}) {
  const [form, setForm] = useState(createInitialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const youtubeEmbed = useMemo(
    () => getYoutubeEmbedUrl(form.youtubeUrl),
    [form.youtubeUrl]
  );

  const toggleCategory = (categoryId) => {
    setForm((prev) => ({
      ...prev,
      targetCategories: prev.targetCategories.includes(categoryId)
        ? prev.targetCategories.filter((id) => id !== categoryId)
        : [...prev.targetCategories, categoryId],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const name = form.name.trim();
    const title = form.title.trim();
    const description = form.description.trim();
    const targetUrl = form.targetUrl.trim();
    const youtubeUrl = form.youtubeUrl.trim();
    const budgetTotal = Number(form.budgetTotal);

    if (!name || !title || !description || !targetUrl) {
      setError('יש למלא שם קמפיין, כותרת מודעה, תיאור ל-AI וקישור יעד.');
      return;
    }
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      setError(`תיאור המודעה מוגבל לעד ${MAX_DESCRIPTION_LENGTH} תווים.`);
      return;
    }
    if (!isValidHttpUrl(targetUrl)) {
      setError('קישור היעד חייב להתחיל ב-https:// או http://.');
      return;
    }
    if (youtubeUrl && !youtubeEmbed) {
      setError('נא להזין קישור תקין לסרטון YouTube בלבד (לדוגמה watch?v=... או youtu.be/...).');
      return;
    }
    if (Number.isNaN(budgetTotal) || budgetTotal <= 0) {
      setError('יש להזין תקציב כולל תקין גדול מ-0 ש"ח.');
      return;
    }
    if (!form.startDate || !form.endDate) {
      setError('יש לבחור תאריך התחלה ותאריך סיום לקמפיין.');
      return;
    }
    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError('תאריך הסיום חייב להיות מאוחר או שווה לתאריך ההתחלה.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createCampaign({
        name,
        creative: { title, description, targetUrl, youtubeUrl },
        targetCategories: form.targetCategories,
        budgetTotal,
        startDate: form.startDate,
        endDate: form.endDate,
      });
      setForm(createInitialForm());
      onCreated(created);
    } catch (err) {
      setError(extractErrorMessage(err, 'שגיאה ביצירת הקמפיין.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={CARD_CLASSES}>
      <div className="mb-5 border-b border-stone-200/80 pb-4 dark:border-slate-800/80">
        <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
          יצירת קמפיין חדש
        </h2>
        <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
          כל קמפיין חדש נשלח בסטטוס pending לאישור מנהל המערכת. תעריפי ברירת מחדל לפי הסכמה: ₪0.05 לחשיפה · ₪1.50 להקלקה.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="campaign-name" className={LABEL_CLASSES}>
              שם הקמפיין (פנימי לניהול) <span className="text-[#D81B45]">*</span>
            </label>
            <input
              id="campaign-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="לדוגמה: קמפיין חורף תשפ״ז"
              className={INPUT_CLASSES}
            />
          </div>

          <div>
            <label htmlFor="creative-title" className={LABEL_CLASSES}>
              כותרת המודעה לצופים <span className="text-[#D81B45]">*</span>
            </label>
            <input
              id="creative-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="לדוגמה: סדרת שיעורים קצרים לחיזוק יומי"
              className={INPUT_CLASSES}
            />
          </div>

          <div className="md:col-span-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="creative-description" className="block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
                תיאור המודעה (ל-AI ולצופים) <span className="text-[#D81B45]">*</span>
              </label>
              <span
                className={`text-xs ${
                  form.description.length >= MAX_DESCRIPTION_LENGTH
                    ? 'font-semibold text-[#D81B45] dark:text-rose-400'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {form.description.length}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>
            <textarea
              id="creative-description"
              rows={3}
              required
              maxLength={MAX_DESCRIPTION_LENGTH}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="תארו בקצרה במה מדובר, למי המודעה מתאימה ומה הצופה מקבל — הטקסט עוזר למנוע ה-AI להתאים את המודעה לסרטונים רלוונטיים."
              className={INPUT_CLASSES}
            />
          </div>

          <div>
            <label htmlFor="creative-targetUrl" className={LABEL_CLASSES}>
              קישור יעד בלחיצה <span className="text-[#D81B45]">*</span>
            </label>
            <input
              id="creative-targetUrl"
              type="url"
              required
              dir="ltr"
              value={form.targetUrl}
              onChange={(e) => setForm((p) => ({ ...p, targetUrl: e.target.value }))}
              placeholder="https://example.co.il/landing"
              className={`${INPUT_CLASSES} text-left`}
            />
          </div>

          <div>
            <label htmlFor="creative-youtubeUrl" className={LABEL_CLASSES}>
              קישור לסרטון YouTube (אופציונלי לפיד, נדרש ל-Pre-roll)
            </label>
            <input
              id="creative-youtubeUrl"
              type="url"
              dir="ltr"
              value={form.youtubeUrl}
              onChange={(e) => setForm((p) => ({ ...p, youtubeUrl: e.target.value }))}
              placeholder="https://www.youtube.com/watch?v=..."
              className={`${INPUT_CLASSES} text-left`}
            />
            {form.youtubeUrl.trim() && !youtubeEmbed && (
              <p className="mt-1 text-xs text-red-600 dark:text-rose-400">
                לא זוהה קישור YouTube תקין. הדביקו כתובת מלאה של סרטון מ-YouTube.
              </p>
            )}
          </div>
        </div>

        {youtubeEmbed && (
          <div className="max-w-md overflow-hidden rounded-xl border border-stone-200/80 bg-black dark:border-slate-800">
            <div className="border-b border-stone-200/80 bg-stone-50 px-3 py-1.5 text-xs font-medium text-[#475569] dark:border-slate-800 dark:bg-[#0F1629] dark:text-[#94A3B8]">
              תצוגה מקדימה לפרסומת Pre-roll
            </div>
            <div className="aspect-video w-full">
              <iframe
                src={youtubeEmbed}
                title="תצוגה מקדימה למודעה"
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="budgetTotal" className={LABEL_CLASSES}>
              תקציב כולל בש״ח <span className="text-[#D81B45]">*</span>
            </label>
            <input
              id="budgetTotal"
              type="number"
              required
              min="1"
              step="0.01"
              dir="ltr"
              value={form.budgetTotal}
              onChange={(e) => setForm((p) => ({ ...p, budgetTotal: e.target.value }))}
              placeholder="250"
              className={`${INPUT_CLASSES} text-left`}
            />
          </div>

          <div>
            <label htmlFor="startDate" className={LABEL_CLASSES}>
              תאריך התחלה <span className="text-[#D81B45]">*</span>
            </label>
            <input
              id="startDate"
              type="date"
              required
              dir="ltr"
              value={form.startDate}
              onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
              className={`${INPUT_CLASSES} text-left`}
            />
          </div>

          <div>
            <label htmlFor="endDate" className={LABEL_CLASSES}>
              תאריך סיום <span className="text-[#D81B45]">*</span>
            </label>
            <input
              id="endDate"
              type="date"
              required
              dir="ltr"
              min={form.startDate}
              value={form.endDate}
              onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
              className={`${INPUT_CLASSES} text-left`}
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              קטגוריות יעד לפילוח AI (בחירה מרובה, אופציונלי)
            </span>
            {form.targetCategories.length > 0 && (
              <span className="text-xs font-semibold text-[#D81B45] dark:text-rose-400">
                נבחרו {form.targetCategories.length}
              </span>
            )}
          </div>

          {categoriesError && (
            <p className="text-xs text-amber-700 dark:text-amber-400">{categoriesError}</p>
          )}

          {categories.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const id = cat._id || cat.id;
                const label = cat.name || cat.title || cat.slug || 'קטגוריה';
                const isSelected = form.targetCategories.includes(id);

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleCategory(id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      isSelected
                        ? 'border-[#D81B45] bg-[#D81B45] text-white shadow-sm shadow-[#D81B45]/20'
                        : 'border-stone-200/80 bg-stone-50 text-[#475569] hover:border-[#D81B45]/50 hover:text-[#0F172A] dark:border-slate-800/80 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:border-[#D81B45]/50 dark:hover:text-white'
                    }`}
                  >
                    {isSelected ? `✓ ${label}` : label}
                  </button>
                );
              })}
            </div>
          ) : (
            !categoriesError && (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                אין קטגוריות זמינות להצגה כרגע.
              </p>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-200/80 pt-4 dark:border-slate-800/80">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-stone-200/80 bg-white px-5 py-2 text-sm font-medium text-[#0F172A] shadow-xs transition hover:bg-stone-100 dark:border-slate-800/80 dark:bg-[#0F1629] dark:text-slate-100 dark:hover:bg-[#1D2840]"
          >
            ביטול
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-[#D81B45] px-6 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'שולח קמפיין...' : 'צור קמפיין'}
          </button>
        </div>
      </form>
    </section>
  );
}