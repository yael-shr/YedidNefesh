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

// פלטה מיושרת לשפה העיצובית של ידיד נפש: אדום-ארגמן ראשי, נייבי/סלייט, ירוק/ענבר להדגשות
const PIE_COLORS = ['#D81B45', '#D97706', '#334155', '#059669', '#64748b', '#94a3b8'];

function useIsDarkMode() {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    const update = () => setIsDark(root.classList.contains('dark'));
    update();

    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

function EmptyChartState({ text }) {
  return (
    <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-stone-200 bg-stone-50/70 text-sm text-[#64748B] dark:border-slate-800/80 dark:bg-[#0F1629]/60 dark:text-[#94A3B8]">
      {text}
    </div>
  );
}

export default function AdminDashboardCharts() {
  const isDark = useIsDarkMode();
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

  const chartTheme = isDark
    ? {
        gridStroke: '#1E293B',
        axisTick: { fill: '#94A3B8', fontSize: 12 },
        tooltipStyle: {
          backgroundColor: '#161F33',
          borderColor: '#334155',
          borderRadius: '12px',
          color: '#FFFFFF',
          fontSize: '12px',
          boxShadow: '0 8px 24px rgba(2, 6, 23, 0.55)',
        },
        pieStroke: '#161F33',
        signupsStroke: '#D81B45',
        signupsFill: '#D81B45',
        viewsStroke: '#D97706',
        viewsFill: '#D97706',
        channelsFill: '#E2E8F0',
        impressionsFill: '#64748B',
        clicksFill: '#D81B45',
      }
    : {
        gridStroke: '#E7E5E4',
        axisTick: { fill: '#64748B', fontSize: 12 },
        tooltipStyle: {
          backgroundColor: '#FFFFFF',
          borderColor: '#E7E5E4',
          borderRadius: '12px',
          color: '#0F172A',
          fontSize: '12px',
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
        },
        pieStroke: '#FFFFFF',
        signupsStroke: '#D81B45',
        signupsFill: '#D81B45',
        viewsStroke: '#D97706',
        viewsFill: '#D97706',
        channelsFill: '#0F172A',
        impressionsFill: '#475569',
        clicksFill: '#D81B45',
      };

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
        className="rounded-2xl border border-stone-200/80 bg-white p-6 text-right text-sm text-[#475569] shadow-sm dark:border-slate-800/60 dark:bg-[#161F33] dark:text-[#94A3B8]"
      >
        טוען נתוני אנליטיקה...
      </div>
    );
  }

  if (error) {
    return (
      <div
        dir="rtl"
        className="rounded-2xl border border-red-200 bg-red-50 p-4 text-right text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-rose-300"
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
          <span className="h-2.5 w-2.5 rounded-full bg-[#D81B45]" />
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            אנליטיקה וביצועי מערכת
          </h2>
        </div>

        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          style={{ colorScheme: isDark ? 'dark' : 'light' }}
          className="rounded-full border border-stone-200/80 bg-white px-4 py-1.5 text-sm font-medium text-[#0F172A] shadow-xs transition hover:bg-stone-50 focus:border-[#D81B45]/60 focus:outline-none dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:hover:bg-[#1D2840]"
        >
          <option value={7} className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
            7 ימים
          </option>
          <option value={14} className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
            14 ימים
          </option>
          <option value={30} className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
            30 ימים
          </option>
          <option value={90} className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
            90 ימים
          </option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-semibold text-[#0F172A] dark:text-white">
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
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
                <XAxis dataKey="date" tick={chartTheme.axisTick} />
                <YAxis allowDecimals={false} tick={chartTheme.axisTick} />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="signups"
                  name="הרשמות"
                  stroke={chartTheme.signupsStroke}
                  fill={chartTheme.signupsFill}
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                {hasPeriodViews && (
                  <Area
                    type="monotone"
                    dataKey="views"
                    name="צפיות"
                    stroke={chartTheme.viewsStroke}
                    fill={chartTheme.viewsFill}
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-semibold text-[#0F172A] dark:text-white">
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
                        stroke={chartTheme.pieStroke}
                        strokeWidth={1.5}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={chartTheme.tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
          <h3 className="mb-3 font-semibold text-[#0F172A] dark:text-white">
            5 ערוצים מובילים
          </h3>
          {topChannelsData.length === 0 ? (
            <EmptyChartState text="אין עדיין נתוני ערוצים להצגה" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topChannelsData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
                  <XAxis type="number" allowDecimals={false} tick={chartTheme.axisTick} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={185}
                    tick={chartTheme.axisTick}
                  />
                  <Tooltip contentStyle={chartTheme.tooltipStyle} />
                  <Bar
                    dataKey="viewsValue"
                    name="צפיות"
                    fill={chartTheme.channelsFill}
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]">
          <h3 className="mb-3 font-semibold text-[#0F172A] dark:text-white">
            ביצועי קמפיינים
          </h3>
          {data.campaigns.length === 0 ? (
            <EmptyChartState text="אין עדיין נתוני קמפיינים להצגה" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.campaigns}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
                  <XAxis dataKey="name" tick={chartTheme.axisTick} />
                  <YAxis allowDecimals={false} tick={chartTheme.axisTick} />
                  <Tooltip
                    contentStyle={chartTheme.tooltipStyle}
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
                    fill={chartTheme.impressionsFill}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="clicks"
                    name="הקלקות"
                    fill={chartTheme.clicksFill}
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