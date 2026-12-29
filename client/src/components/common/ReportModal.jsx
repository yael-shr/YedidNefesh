import { useState } from 'react';
import api from '../../services/api';

const REPORT_REASONS = [
  { value: 'inappropriate_content', label: 'תוכן לא ראוי או פוגעני' },
  { value: 'spam', label: 'ספאם או פרסום מטעה' },
  { value: 'copyright_claim', label: 'הפרת זכויות יוצרים' },
  { value: 'general_issue', label: 'בעיה כללית / אחר' },
];

export default function ReportModal({ targetType, targetId, targetName, onClose }) {
  const [reason, setReason] = useState(REPORT_REASONS[0].value);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setStatus({ type: '', text: '' });

      await api.post('/reports', {
        targetType,
        targetId,
        reason,
        details: details.trim() || undefined,
      });

      setStatus({ type: 'success', text: 'הדיווח נשלח בהצלחה ויועבר לבדיקת מנהל המערכת.' });
      setTimeout(() => onClose(), 1500);
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.response?.data?.error?.message || 'שגיאה בשליחת הדיווח. נסי שוב.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#161F33]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            🚩 דיווח על {targetType === 'video' ? 'סרטון' : 'ערוץ'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-[#1E293B] dark:hover:text-white"
            aria-label="סגור"
          >
            ✕
          </button>
        </div>

        {targetName && (
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            מדווח על: <span className="font-semibold text-[#0F172A] dark:text-white">{targetName}</span>
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              סיבת הדיווח
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#D81B45] dark:border-slate-700 dark:bg-[#0F1629] dark:text-white"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              פירוט נוסף (אופציונלי)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="הסבירי בקצרה מה הבעיה..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-[#0F172A] placeholder-slate-400 outline-none focus:border-[#D81B45] dark:border-slate-700 dark:bg-[#0F1629] dark:text-white dark:placeholder-slate-500"
            />
          </div>

          {status.text && (
            <p
              className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                status.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-rose-300'
              }`}
            >
              {status.text}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-[#1E293B]"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#D81B45] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#B01235] disabled:opacity-50"
            >
              {submitting ? 'שולח...' : 'שליחת דיווח'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}