import { useState } from 'react';
import {
  CARD_CLASSES,
  STATUS_META,
  getYoutubeEmbedUrl,
  formatCurrency,
  formatDate,
} from './advertiserUtils';

export default function CampaignCard({ campaign, categoryNameMap = {} }) {
  const [showPreview, setShowPreview] = useState(false);

  const statusInfo = STATUS_META[campaign.status] || {
    label: campaign.status || 'לא ידוע',
    classes:
      'border-slate-300 bg-slate-200 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300',
  };

  const budget = Number(campaign.budgetTotal || 0);
  const spent = Number(campaign.spent || 0);
  const spendPercent = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
  const impressions = Number(campaign.impressionsCount || 0);
  const clicks = Number(campaign.clicksCount || 0);
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const embedUrl = getYoutubeEmbedUrl(campaign.creative?.youtubeUrl);

  const categoryNames = (campaign.targetCategories || [])
    .map((item) =>
      typeof item === 'object' && item !== null
        ? item.name || item.title || categoryNameMap[item._id]
        : categoryNameMap[item]
    )
    .filter(Boolean);

  return (
    <article className={`${CARD_CLASSES} flex flex-col justify-between gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-slate-900 dark:text-white">
            {campaign.name}
          </h3>
          <p className="mt-0.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            {campaign.creative?.title}
          </p>
          {campaign.creative?.description && (
            <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {campaign.creative.description}
            </p>
          )}
        </div>
        <span
          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${statusInfo.classes}`}
        >
          {statusInfo.label}
        </span>
      </div>

      <div>
        <span
          className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium ${
            embedUrl
              ? 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300'
              : 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-700/60 dark:text-slate-300'
          }`}
        >
          {embedUrl ? 'כולל וידאו YouTube (פיד + Pre-roll)' : 'טקסט לפיד בלבד'}
        </span>
      </div>

      {campaign.status === 'rejected' && campaign.rejectionReason && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300">
          <span className="font-bold">סיבת דחייה: </span>
          {campaign.rejectionReason}
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">ניצול תקציב</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {formatCurrency(spent)} / {formatCurrency(budget)} ({spendPercent.toFixed(0)}%)
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              spendPercent >= 95
                ? 'bg-red-500'
                : spendPercent >= 75
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
            }`}
            style={{ width: `${spendPercent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">חשיפות</p>
          <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
            {impressions.toLocaleString('he-IL')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">הקלקות</p>
          <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
            {clicks.toLocaleString('he-IL')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">CTR</p>
          <p className="mt-0.5 text-base font-bold text-amber-600 dark:text-amber-400">
            {ctr.toFixed(2)}%
          </p>
        </div>
      </div>

      {categoryNames.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {categoryNames.map((catName, idx) => (
            <span
              key={`${campaign._id}-cat-${idx}`}
              className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300"
            >
              {catName}
            </span>
          ))}
        </div>
      )}

      {embedUrl && showPreview && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-700">
          <div className="aspect-video w-full">
            <iframe
              src={embedUrl}
              title={campaign.creative?.title || campaign.name}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
        <span>
          {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}
        </span>
        <div className="flex items-center gap-3">
          {embedUrl && (
            <button
              type="button"
              onClick={() => setShowPreview((prev) => !prev)}
              className="font-semibold text-amber-600 transition hover:text-amber-500 dark:text-amber-400"
            >
              {showPreview ? 'הסתר וידאו' : 'צפה בווידאו'}
            </button>
          )}
          {campaign.creative?.targetUrl && (
            <a
              href={campaign.creative.targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-700 underline transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              קישור יעד
            </a>
          )}
        </div>
      </div>
    </article>
  );
}