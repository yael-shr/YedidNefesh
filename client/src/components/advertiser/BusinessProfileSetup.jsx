import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getMeApi } from '../../services/userService';
import { createBusinessProfile } from '../../services/businessService';
import {
  CARD_CLASSES,
  INPUT_CLASSES,
  LABEL_CLASSES,
  extractErrorMessage,
} from './advertiserUtils';

export default function BusinessProfileSetup({ onSuccess }) {
  const { i18n } = useTranslation();
  const { user, updateUserState } = useAuth();
  const [form, setForm] = useState({
    companyName: '',
    businessIdNumber: '',
    contactEmail: user?.email || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const payload = {
      companyName: form.companyName.trim(),
      businessIdNumber: form.businessIdNumber.trim(),
      contactEmail: (form.contactEmail || user?.email || '').trim().toLowerCase(),
    };

    if (payload.companyName.length < 2 || payload.companyName.length > 100) {
      setError(i18n.language === 'en'
        ? 'Business name must contain 2–100 characters.'
        : 'שם החברה / העסק חייב להכיל בין 2 ל-100 תווים.');
      return;
    }

    if (!payload.businessIdNumber || !payload.contactEmail) {
      setError(i18n.language === 'en'
        ? 'Please fill all required business profile fields.'
        : 'יש למלא את כל שדות החובה להקמת הפרופיל העסקי.');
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
      className="mx-auto max-w-2xl px-4 py-10 sm:px-6"
    >
      <div className="mb-8 text-center">
        <span className="inline-flex items-center rounded-full border border-[#D81B45]/25 bg-[#D81B45]/10 px-3.5 py-1 text-xs font-semibold text-[#D81B45] dark:border-[#D81B45]/30 dark:bg-[#D81B45]/15 dark:text-rose-300">
          {i18n.language === 'en'
            ? 'Advertiser module · YedidNefesh'
            : 'מודול מפרסמים · YedidNefesh'}
        </span>
        <h1 className="mt-4 text-3xl font-bold text-[#0F172A] dark:text-white">
          {i18n.language === 'en'
            ? 'Create advertiser business profile'
            : 'הקמת פרופיל עסקי למפרסם'}
        </h1>
        <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">
          {i18n.language === 'en'
            ? 'Complete your business details once to manage campaigns, target audiences and track budget and performance.'
            : 'השלימו את פרטי העסק פעם אחת כדי לנהל קמפיינים, למקד קהל יעד ולעקוב אחר ביצועים ותקציב בזמן אמת.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className={`${CARD_CLASSES} space-y-5`}>
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="companyName" className={LABEL_CLASSES}>
            שם חברה / עסק <span className="text-[#D81B45]">*</span>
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
            מספר ח.פ. / ע.מ. <span className="text-[#D81B45]">*</span>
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
            אימייל ליצירת קשר <span className="text-[#D81B45]">*</span>
          </label>
          <input
            id="contactEmail"
            type="email"
            required
            dir="ltr"
            value={form.contactEmail || user?.email || ''}
            onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))}
            placeholder="ads@company.co.il"
            className={`${INPUT_CLASSES} text-left`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/80 pt-4 dark:border-slate-800/80">
          <Link
            to="/profile"
            className="text-sm font-medium text-[#64748B] transition hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white"
          >
            חזרה לפרופיל האישי
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-[#D81B45] px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'מקים פרופיל עסקי...' : 'הקם פרופיל עסקי'}
          </button>
        </div>
      </form>
    </div>
  );
}