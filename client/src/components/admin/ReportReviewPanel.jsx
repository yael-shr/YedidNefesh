import { ActionButton, EmptyState, Header } from './CampaignReviewPanel.jsx';
import { useTranslation } from 'react-i18next';

export function ReportReviewPanel({ reports, onResolve }) {
  const { i18n } = useTranslation();
  return (
    <div className="space-y-4">
      <Header
        title={i18n.language === 'en'
          ? 'Open user reports'
          : 'תור דיווחי משתמשים פתוחים'}
        count={reports.length}
      />

      {reports.length === 0 ? (
        <EmptyState
          icon="celebration"
          title={i18n.language === 'en'
            ? 'There are no open reports.'
            : 'אין דיווחים פתוחים לטיפול כרגע.'}
        />
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <article
              key={report._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center dark:border-slate-800/60 dark:bg-[#161F33]"
            >
              <div>
                <p className="text-xs font-bold text-[#D81B45]">
                  {i18n.language === 'en'
                    ? `Report on ${report.targetType || 'content'}`
                    : `דיווח על ${report.targetType || 'תוכן'}`}
                </p>
                <h3 className="mt-2 font-bold text-[#0F172A] dark:text-white">
                  {i18n.language === 'en' ? 'Reason' : 'סיבה'}: {report.reason}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {i18n.language === 'en' ? 'Details' : 'פרטים'}: {report.details || (i18n.language === 'en' ? 'No additional details' : 'ללא פירוט נוסף')}
                </p>
              </div>
              <div className="flex gap-2.5">
                <ActionButton onClick={() => onResolve(report._id, 'actioned')} tone="danger">
                  {i18n.language === 'en' ? 'Take action and close' : 'נקוט פעולה וסגור'}
                </ActionButton>
                <ActionButton onClick={() => onResolve(report._id, 'dismissed')} tone="neutral">
                  {i18n.language === 'en' ? 'Dismiss report' : 'דחה דיווח'}
                </ActionButton>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
