import { useState } from 'react';
import {
  CARD_CLASSES,
  STATUS_META,
  getYoutubeEmbedUrl,
  formatCurrency,
  formatDate,
} from './advertiserUtils';

export default function CampaignCard({
  campaign,
  categoryNameMap = {},
  onEdit,
  onDelete,
  isDeleting = false,
}) {
  const [showPreview, setShowPreview] = useState(false);

  const statusInfo = STATUS_META[campaign.status] || {
    label: campaign.status || 'לא ידוע',
    classes:
      'border-stone-200 bg-stone-100 text-[#475569] dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8]',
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
    <article className={`${CARD_CLASSES} flex flex-col justify-between gap-4 transition hover:border-[#D81B45]/25 hover:shadow-md dark:hover:border-[#D81B45]/35`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-[#0F172A] dark:text-white">
            {campaign.name}
          </h3>
          <p className="mt-0.5 text-sm font-medium text-[#475569] dark:text-slate-200">
            {campaign.creative?.title}
          </p>
          {campaign.creative?.description && (
            <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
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
          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            embedUrl
              ? 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300'
              : 'border-stone-200 bg-stone-100 text-[#475569] dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8]'
          }`}
        >
          {embedUrl ? 'כולל וידאו YouTube (פיד + Pre-roll)' : 'טקסט לפיד בלבד'}
        </span>
      </div>

      {campaign.status === 'rejected' && campaign.rejectionReason && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300">
          <span className="font-bold">סיבת דחייה: </span>
          {campaign.rejectionReason}
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-[#64748B] dark:text-[#94A3B8]">ניצול תקציב</span>
          <span className="font-semibold text-[#0F172A] dark:text-slate-200">
            {formatCurrency(spent)} / {formatCurrency(budget)} ({spendPercent.toFixed(0)}%)
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-[#0F1629]">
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
        <div className="rounded-xl border border-stone-200/80 bg-stone-50 p-3 text-center dark:border-slate-800/80 dark:bg-[#0F1629]">
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">חשיפות</p>
          <p className="mt-0.5 text-base font-bold text-[#0F172A] dark:text-white">
            {impressions.toLocaleString('he-IL')}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200/80 bg-stone-50 p-3 text-center dark:border-slate-800/80 dark:bg-[#0F1629]">
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">הקלקות</p>
          <p className="mt-0.5 text-base font-bold text-[#0F172A] dark:text-white">
            {clicks.toLocaleString('he-IL')}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200/80 bg-stone-50 p-3 text-center dark:border-slate-800/80 dark:bg-[#0F1629]">
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">CTR</p>
          <p className="mt-0.5 text-base font-bold text-[#D81B45] dark:text-rose-400">
            {ctr.toFixed(2)}%
          </p>
        </div>
      </div>

      {categoryNames.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {categoryNames.map((catName, idx) => (
            <span
              key={`${campaign._id}-cat-${idx}`}
              className="rounded-full border border-stone-200/80 bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-[#475569] dark:border-slate-800 dark:bg-[#0F1629] dark:text-[#94A3B8]"
            >
              {catName}
            </span>
          ))}
        </div>
      )}

      {embedUrl && showPreview && (
        <div className="overflow-hidden rounded-xl border border-stone-200/80 bg-black dark:border-slate-800">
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

      <div className="space-y-3 border-t border-stone-200/80 pt-3 text-xs text-[#64748B] dark:border-slate-800/80 dark:text-[#94A3B8]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}
          </span>
          <div className="flex items-center gap-3">
            {embedUrl && (
              <button
                type="button"
                onClick={() => setShowPreview((prev) => !prev)}
                className="font-semibold text-[#D81B45] transition hover:text-[#B01235] dark:text-rose-400 dark:hover:text-rose-300"
              >
                {showPreview ? 'הסתר וידאו' : 'צפה בווידאו'}
              </button>
            )}
            {campaign.creative?.targetUrl && (
              <a
                href={campaign.creative.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#475569] underline transition hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
              >
                קישור יעד
              </a>
            )}
          </div>
        </div>

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => onEdit(campaign)}
                title="עריכה תחזיר את הקמפיין לממתין לאישור מנהל"
                className="flex-1 cursor-pointer rounded-xl border border-stone-200/80 bg-stone-50 px-3 py-2 text-xs font-semibold text-[#0F172A] transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-[#0F1629] dark:text-slate-200 dark:hover:border-amber-500/40 dark:hover:bg-amber-500/10 dark:hover:text-amber-300"
              >
                עריכה
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => onDelete(campaign._id)}
                className="flex-1 cursor-pointer rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300 dark:hover:bg-red-950/70"
              >
                {isDeleting ? 'מוחק...' : 'מחיקה'}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}