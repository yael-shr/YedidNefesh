import { useMemo } from 'react';
import { CARD_CLASSES, formatCurrency } from './advertiserUtils';

export default function AdvertiserKpiBar({ campaigns }) {
  const kpis = useMemo(() => {
    const totals = campaigns.reduce(
      (acc, c) => {
        acc.impressions += Number(c.impressionsCount || 0);
        acc.clicks += Number(c.clicksCount || 0);
        acc.spent += Number(c.spent || 0);
        acc.budget += Number(c.budgetTotal || 0);
        if (c.status === 'active' || c.status === 'approved') acc.activeCount += 1;
        if (c.status === 'pending') acc.pendingCount += 1;
        return acc;
      },
      { impressions: 0, clicks: 0, spent: 0, budget: 0, activeCount: 0, pendingCount: 0 }
    );

    const ctr = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
    const budgetPercent =
      totals.budget > 0 ? Math.min(100, (totals.spent / totals.budget) * 100) : 0;

    return { ...totals, ctr, budgetPercent };
  }, [campaigns]);

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className={CARD_CLASSES}>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          סך חשיפות (Impressions)
        </p>
        <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
          {kpis.impressions.toLocaleString('he-IL')}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {kpis.activeCount} פעילים · {kpis.pendingCount} ממתינים לאישור
        </p>
      </div>

      <div className={CARD_CLASSES}>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          סך הקלקות (Clicks)
        </p>
        <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
          {kpis.clicks.toLocaleString('he-IL')}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          מתוך {campaigns.length} קמפיינים
        </p>
      </div>

      <div className={CARD_CLASSES}>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">CTR ממוצע</p>
        <p className="mt-2 text-3xl font-bold text-amber-600 dark:text-amber-400">
          {kpis.ctr.toFixed(2)}%
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">יחס הקלקה לחשיפה</p>
      </div>

      <div className={CARD_CLASSES}>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          ניצול תקציב כולל
        </p>
        <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
          {formatCurrency(kpis.spent)}
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          מתוך {formatCurrency(kpis.budget)} ({kpis.budgetPercent.toFixed(0)}%)
        </p>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-amber-500 transition-all duration-300"
            style={{ width: `${kpis.budgetPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
}