import { ActionButton, EmptyState, Header } from './CampaignReviewPanel.jsx';

export function ReportReviewPanel({ reports, onResolve }) {
  return (
    <div className="space-y-4">
      <Header title="תור דיווחי משתמשים פתוחים" count={reports.length} />

      {reports.length === 0 ? (
        <EmptyState icon="✨" title="אין דיווחים פתוחים לטיפול כרגע." />
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <article
              key={report._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800/60 dark:bg-[#161F33]"
            >
              <div>
                <p className="text-xs font-bold text-[#D81B45]">🚩 דיווח על {report.targetType || 'תוכן'}</p>
                <h3 className="mt-2 font-bold text-[#0F172A] dark:text-white">סיבה: {report.reason}</h3>
                <p className="mt-1 text-xs text-slate-500">{report.details || 'ללא פירוט נוסף'}</p>
              </div>
              <div className="flex gap-2.5">
                <ActionButton onClick={() => onResolve(report._id, 'actioned')} tone="danger">
                  נקוט פעולה וסגור
                </ActionButton>
                <ActionButton onClick={() => onResolve(report._id, 'dismissed')} tone="neutral">
                  דחה דיווח
                </ActionButton>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
