import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMeApi } from '../../services/userService';
import { createBusinessProfile } from '../../services/businessService';
import {
  CARD_CLASSES,
  INPUT_CLASSES,
  LABEL_CLASSES,
  extractErrorMessage,
} from './advertiserUtils';

export default function BusinessProfileSetup({ onSuccess }) {
  const { user, updateUserState } = useAuth();
  const [form, setForm] = useState({
    companyName: '',
    businessIdNumber: '',
    contactEmail: user?.email || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.email) {
      setForm((prev) =>
        prev.contactEmail ? prev : { ...prev, contactEmail: user.email }
      );
    }
  }, [user?.email]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const payload = {
      companyName: form.companyName.trim(),
      businessIdNumber: form.businessIdNumber.trim(),
      contactEmail: form.contactEmail.trim().toLowerCase(),
    };

    if (payload.companyName.length < 2 || payload.companyName.length > 100) {
      setError('שם החברה / העסק חייב להכיל בין 2 ל-100 תווים.');
      return;
    }

    if (!payload.businessIdNumber || !payload.contactEmail) {
      setError('יש למלא את כל שדות החובה להקמת הפרופיל העסקי.');
      return;
    }

    setLoading(true);
    try {
      await createBusinessProfile(payload);
      onSuccess();

      try {
        const freshUser = await getMeApi();
        if (freshUser) updateUserState(freshUser);
      } catch {
        // הפרופיל הוקם והמצב המקומי עודכן דרך onSuccess
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'שגיאה בהקמת הפרופיל העסקי.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="mx-auto min-h-[calc(100vh-8rem)] max-w-2xl rounded-3xl bg-slate-50 px-4 py-10 dark:bg-slate-900 sm:px-8"
    >
      <div className="mb-8 text-center">
        <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
          מודול מפרסמים · YedidNefesh
        </span>
        <h1 className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">
          הקמת פרופיל עסקי למפרסם
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          השלימו את פרטי העסק פעם אחת כדי לנהל קמפיינים, למקד קהל יעד ולעקוב אחר ביצועים ותקציב בזמן אמת.
        </p>
      </div>

      <form onSubmit={handleSubmit} className={`${CARD_CLASSES} space-y-5`}>
        {error && (
          <div className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm font-medium text-red-800 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="companyName" className={LABEL_CLASSES}>
            שם חברה / עסק <span className="text-amber-500">*</span>
          </label>
          <input
            id="companyName"
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={form.companyName}
            onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
            placeholder="לדוגמה: עמותת ידיד נפש"
            className={INPUT_CLASSES}
          />
        </div>

        <div>
          <label htmlFor="businessIdNumber" className={LABEL_CLASSES}>
            מספר ח.פ. / ע.מ. <span className="text-amber-500">*</span>
          </label>
          <input
            id="businessIdNumber"
            type="text"
            required
            dir="ltr"
            value={form.businessIdNumber}
            onChange={(e) => setForm((p) => ({ ...p, businessIdNumber: e.target.value }))}
            placeholder="512345678"
            className={`${INPUT_CLASSES} text-left`}
          />
        </div>

        <div>
          <label htmlFor="contactEmail" className={LABEL_CLASSES}>
            אימייל ליצירת קשר <span className="text-amber-500">*</span>
          </label>
          <input
            id="contactEmail"
            type="email"
            required
            dir="ltr"
            value={form.contactEmail}
            onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))}
            placeholder="ads@company.co.il"
            className={`${INPUT_CLASSES} text-left`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <Link
            to="/profile"
            className="text-sm font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            חזרה לפרופיל האישי
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-amber-600 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'מקים פרופיל עסקי...' : 'הקם פרופיל עסקי'}
          </button>
        </div>
      </form>
    </div>
  );
}