import { useTranslation } from 'react-i18next';
import { AdminIcon } from './AdminIcon.jsx';

export function CampaignReviewPanel({
  campaigns,
  rejectionReasons,
  onReasonChange,
  onReview,
}) {
  const { i18n } = useTranslation();
  return (
    <div className="space-y-4">
      <Header
        title={i18n.language === 'en'
          ? 'Sponsored campaigns awaiting approval'
          : 'קמפיינים ממומנים הממתינים לאישור מנהל'}
        count={campaigns.length}
      />

      {campaigns.length === 0 ? (
        <EmptyState
          icon="celebration"
          title={i18n.language === 'en'
            ? 'No campaigns are currently awaiting approval.'
            : 'אין כרגע קמפיינים חדשים הממתינים לאישור.'}
        />
      ) : (
        <div className="space-y-4">
          {campaigns.map((campaign) => (
            <article
              key={campaign._id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33]"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-slate-800/60">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <StatusBadge>
                      <AdminIcon name="clock" className="h-3.5 w-3.5" />
                      {campaign.status || 'pending'}
                    </StatusBadge>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-[#0F1629] dark:text-slate-300">
                      {i18n.language === 'en' ? 'Budget' : 'תקציב'}: ₪{Number(campaign.budgetTotal || 0).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                    {campaign.name || campaign.creative?.title || (i18n.language === 'en' ? 'Unnamed campaign' : 'קמפיין פרסומי ללא שם')}
                  </h3>
                  {campaign.creative?.targetUrl && (
                    <a
                      href={campaign.creative.targetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#D81B45] underline"
                      dir="ltr"
                    >
                      {campaign.creative.targetUrl}
                    </a>
                  )}
                </div>

                <div className="flex gap-2.5 self-end sm:self-auto">
                  <ActionButton onClick={() => onReview(campaign._id, 'approved')} tone="success">
                    <AdminIcon name="check" className="h-4 w-4" />
                    {i18n.language === 'en' ? 'Approve' : 'אישור לעלייה'}
                  </ActionButton>
                  <ActionButton onClick={() => onReview(campaign._id, 'rejected')} tone="danger">
                    <AdminIcon name="close" className="h-4 w-4" />
                    {i18n.language === 'en' ? 'Reject campaign' : 'דחיית קמפיין'}
                  </ActionButton>
                </div>
              </div>

              <label htmlFor={`rejection-${campaign._id}`} className="mt-4 mb-1.5 block text-xs font-medium text-slate-500">
                {i18n.language === 'en' ? 'Rejection reason' : 'נימוק לדחייה'}
              </label>
              <input
                id={`rejection-${campaign._id}`}
                type="text"
                value={rejectionReasons[campaign._id] || ''}
                onChange={(event) => onReasonChange(campaign._id, event.target.value)}
                placeholder={i18n.language === 'en'
                  ? 'Enter a clear rejection reason...'
                  : 'הזן נימוק ברור לדחייה...'}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-[#0F172A] outline-none focus:border-[#D81B45] dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]"
              />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function Header({ title, count }) {
  const { i18n } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-3 px-1">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="h-3 w-3 shrink-0 rounded-full bg-[#D81B45] ring-4 ring-[#D81B45]/20" />
        <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-white">{title}</h2>
      </div>
      <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
        {i18n.language === 'en' ? 'Total' : 'סה״כ'}: {count}
      </span>
    </div>
  );
}

export function EmptyState({ icon, title }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm dark:border-slate-800/80 dark:bg-[#161F33]">
      <div className="mb-3 flex justify-center text-[#D81B45]">
        <AdminIcon name={icon} className="h-9 w-9" />
      </div>
      <p className="font-semibold text-[#0F172A] dark:text-white">{title}</p>
    </div>
  );
}

export function StatusBadge({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#B45309] dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
      {children}
    </span>
  );
}

export function ActionButton({ children, onClick, tone }) {
  const toneClass = tone === 'success'
    ? 'bg-emerald-600 hover:bg-emerald-700'
    : tone === 'danger'
      ? 'bg-[#D81B45] hover:bg-[#B01235]'
      : 'border border-slate-200 bg-white !text-slate-700';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-95 ${toneClass}`}
    >
      {children}
    </button>
  );
}
