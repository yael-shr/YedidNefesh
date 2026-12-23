import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
} from 'recharts';
import { fetchAdminAnalytics } from '../../services/adminAnalytics';

// פלטה מיושרת ל-App.jsx: אדום ראשי, סלייט לניטרליות, ירוק/ענבר להדגשות
const PIE_COLORS = ['#dc2626', '#1e293b', '#475569', '#059669', '#d97706', '#94a3b8'];

const CHART_THEME = {
  gridStroke: '#e2e8f0',
  axisTick: { fill: '#64748b', fontSize: 12 },
  tooltipStyle: {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderRadius: '12px',
    color: '#0f172a',
    fontSize: '12px',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
  },
  signupsStroke: '#dc2626',
  signupsFill: '#dc2626',
  viewsStroke: '#334155',
  viewsFill: '#64748b',
  channelsFill: '#1e293b',
  impressionsFill: '#334155',
  clicksFill: '#dc2626',
};

function EmptyChartState({ text }) {
  return (
    <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
      {text}
    </div>
  );
}

export default function AdminDashboardCharts() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState({
    trends: [],
    trendsMeta: null,
    categories: [],
    categoriesMeta: null,
    topChannels: [],
    campaigns: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetchAdminAnalytics(days)
      .then((res) => {
        if (!active) return;
        setData({
          trends: Array.isArray(res?.trends) ? res.trends : [],
          trendsMeta: res?.trendsMeta ?? res?.meta ?? null,
          categories: Array.isArray(res?.categories) ? res.categories : [],
          categoriesMeta: res?.categoriesMeta ?? null,
          topChannels: Array.isArray(res?.topChannels) ? res.topChannels : [],
          campaigns: Array.isArray(res?.campaigns) ? res.campaigns : [],
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err?.response?.data?.message || 'שגיאה בטעינת נתוני האנליטיקה מהשרת'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [days]);

  if (loading) {
    return (
      <div
        dir="rtl"
        className="rounded-2xl border border-slate-200 bg-white p-6 text-right text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
      >
        טוען נתוני אנליטיקה...
      </div>
    );
  }

  if (error) {
    return (
      <div
        dir="rtl"
        className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-right text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {error}
      </div>
    );
  }

  const trendsMeta = data.trendsMeta || {};
  const viewsSource = trendsMeta.viewsSource || 'videosTotalFallback';
  const hasDailyStatsTrends =
    viewsSource === 'dailyStats' || viewsSource === 'videoDailyStat';
  const hasPeriodViews = hasDailyStatsTrends || viewsSource === 'videoViews';

  const categoriesSource = data.categoriesMeta?.source || 'videosTotalFallback';
  const isCategoryFilteredByPeriod =
    categoriesSource === 'dailyStats' || categoriesSource === 'videoDailyStat';

  const hasCategoryData = data.categories.some(
    (c) => Number(c?.value ?? c?.views) > 0
  );

  const topChannelsData = data.topChannels.map((ch) => ({
    ...ch,
    viewsValue: Number(ch?.totalViews ?? ch?.views ?? ch?.score ?? 0),
  }));

  return (
    <div dir="rtl" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            אנליטיקה וביצועי מערכת
          </h2>
        </div>

        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value={7}>7 ימים</option>
          <option value={14}>14 ימים</option>
          <option value={30}>30 ימים</option>
          <option value={90}>90 ימים</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              מגמת הרשמות ({days} ימים)
            </h3>
            {hasDailyStatsTrends && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                VideoDailyStat
              </span>
            )}
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME.gridStroke} />
                <XAxis dataKey="date" tick={CHART_THEME.axisTick} />
                <YAxis allowDecimals={false} tick={CHART_THEME.axisTick} />
                <Tooltip contentStyle={CHART_THEME.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="signups"
                  name="הרשמות"
                  stroke={CHART_THEME.signupsStroke}
                  fill={CHART_THEME.signupsFill}
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                {hasPeriodViews && (
                  <Area
                    type="monotone"
                    dataKey="views"
                    name="צפיות"
                    stroke={CHART_THEME.viewsStroke}
                    fill={CHART_THEME.viewsFill}
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              {isCategoryFilteredByPeriod
                ? `התפלגות צפיות לפי קטגוריה (${days} ימים)`
                : 'התפלגות צפיות לפי קטגוריה'}
            </h3>
            {isCategoryFilteredByPeriod && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                VideoDailyStat
              </span>
            )}
          </div>
          {!hasCategoryData ? (
            <EmptyChartState text="אין עדיין צפיות שמשויכות לקטגוריות" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.categories}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={2}
                  >
                    {data.categories.map((entry, idx) => (
                      <Cell
                        key={entry.categoryId || entry.name}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={CHART_THEME.tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 font-semibold text-slate-900 dark:text-slate-100">
            5 ערוצים מובילים
          </h3>
          {topChannelsData.length === 0 ? (
            <EmptyChartState text="אין עדיין נתוני ערוצים להצגה" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topChannelsData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME.gridStroke} />
                  <XAxis type="number" allowDecimals={false} tick={CHART_THEME.axisTick} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={185}
                    tick={CHART_THEME.axisTick}
                  />
                  <Tooltip contentStyle={CHART_THEME.tooltipStyle} />
                  <Bar
                    dataKey="viewsValue"
                    name="צפיות"
                    fill={CHART_THEME.channelsFill}
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 font-semibold text-slate-900 dark:text-slate-100">
            ביצועי קמפיינים
          </h3>
          {data.campaigns.length === 0 ? (
            <EmptyChartState text="אין עדיין נתוני קמפיינים להצגה" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.campaigns}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME.gridStroke} />
                  <XAxis dataKey="name" tick={CHART_THEME.axisTick} />
                  <YAxis allowDecimals={false} tick={CHART_THEME.axisTick} />
                  <Tooltip
                    contentStyle={CHART_THEME.tooltipStyle}
                    formatter={(value, name, props) => {
                      if (name === 'הקלקות' && props?.payload?.ctr != null) {
                        return [`${value} (CTR: ${props.payload.ctr}%)`, name];
                      }
                      return [value, name];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="impressions"
                    name="חשיפות"
                    fill={CHART_THEME.impressionsFill}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="clicks"
                    name="הקלקות"
                    fill={CHART_THEME.clicksFill}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}