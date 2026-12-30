import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  LabelList,
} from 'recharts';
import { useAdminAnalytics } from '../../hooks/useAdminAnalytics';
import { getCategoryColor } from './chartUtils';
import { translateCategoryName } from '../../i18n/categoryNames';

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
    <div className="flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-sm text-slate-500 dark:border-slate-800/80 dark:bg-[#0F1629]/50 dark:text-slate-400">
      <div className="mb-2 text-2xl opacity-60">📊</div>
      <p>{text}</p>
    </div>
  );
}

// קומפוננטת תווית בתוך עמודת הערוצים המובילים – טקסט מנוגד לצבע העמודה (לבן על כהה / כהה על בהיר)
function renderChannelBarLabel(topChannelsData, isDark) {
  return function ChannelBarLabel({ x, y, width, height, value, index }) {
    const name = String(value || '');
    const views = Number(topChannelsData[index]?.viewsValue ?? 0).toLocaleString();
    const fitsInside = width >= 95;
    const centerY = y + height / 2 + 4;

    if (fitsInside) {
      const maxChars = Math.max(6, Math.floor((width - 20) / 7.5));
      const displayName = name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name;
      const insideFill = isDark ? '#0F172A' : '#FFFFFF';
      const countFill = isDark ? '#94A3B8' : '#64748B';

      return (
        <g>
          <text
            x={x + width / 2}
            y={centerY}
            textAnchor="middle"
            fill={insideFill}
            fontSize={12}
            fontWeight={700}
            style={{ pointerEvents: 'none' }}
          >
            <title>{name}</title>
            {displayName}
          </text>
          <text
            x={x + width + 8}
            y={centerY}
            textAnchor="start"
            fill={countFill}
            fontSize={11}
            fontWeight={600}
            style={{ direction: 'ltr', pointerEvents: 'none' }}
          >
            {views}
          </text>
        </g>
      );
    }

    return (
      <foreignObject x={x + width + 8} y={y} width={220} height={height}>
        <div
          dir="rtl"
          title={name}
          style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            fontWeight: 600,
            color: isDark ? '#F8FAFC' : '#0F172A',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            pointerEvents: 'none',
          }}
        >
          <span>{name}</span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 500,
              color: isDark ? '#94A3B8' : '#64748B',
            }}
          >
            ({views})
          </span>
        </div>
      </foreignObject>
    );
  };
}

export default function AdminDashboardCharts() {
  const { i18n } = useTranslation();
  const isEnglish = i18n.language === 'en';
  const isDark = useIsDarkMode();
  const [days, setDays] = useState(30);
  const { data, loading, error } = useAdminAnalytics(days);

  const chartTheme = isDark
    ? {
        gridStroke: 'rgba(51, 65, 85, 0.35)',
        axisTick: { fill: '#94A3B8', fontSize: 11 },
        tooltipStyle: {
          backgroundColor: '#161F33',
          borderColor: '#334155',
          borderRadius: '12px',
          color: '#FFFFFF',
          fontSize: '12px',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.6)',
          direction: isEnglish ? 'ltr' : 'rtl',
          textAlign: isEnglish ? 'left' : 'right',
        },
        pieStroke: '#161F33',
        signupsStroke: '#D81B45',
        signupsFill: '#D81B45',
        viewsStroke: '#D97706',
        viewsFill: '#D97706',
        channelsFill: '#E2E8F0', // עמודה בהירה וניגודית על כרטיס כהה
        impressionsFill: '#94A3B8', // סלייט בהיר בולט במצב כהה
        clicksFill: '#D81B45',
      }
    : {
        gridStroke: '#F1F5F9',
        axisTick: { fill: '#64748B', fontSize: 11 },
        tooltipStyle: {
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: '12px',
          color: '#0F172A',
          fontSize: '12px',
          boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1)',
          direction: isEnglish ? 'ltr' : 'rtl',
          textAlign: isEnglish ? 'left' : 'right',
        },
        pieStroke: '#FFFFFF',
        signupsStroke: '#D81B45',
        signupsFill: '#D81B45',
        viewsStroke: '#D97706',
        viewsFill: '#D97706',
        channelsFill: '#0F172A', // עמודה נייבי כהה על כרטיס בהיר
        impressionsFill: '#475569', // כחול-אפור בולט במצב בהיר
        clicksFill: '#D81B45',
      };

  if (loading) {
    return (
      <div
        dir={isEnglish ? 'ltr' : 'rtl'}
        className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm font-medium text-slate-500 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33] dark:text-slate-400"
      >
        <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-3 border-[#D81B45] border-t-transparent" />
        {isEnglish ? 'Loading analytics and chart data...' : 'טוען נתוני אנליטיקה וגרפים...'}
      </div>
    );
  }

  if (error) {
    return (
      <div
        dir={isEnglish ? 'ltr' : 'rtl'}
        className="rounded-2xl border border-red-200 bg-red-50 p-5 text-right text-sm font-medium text-red-700 shadow-sm dark:border-red-900/60 dark:bg-red-950/40 dark:text-rose-300"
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
    <div dir={isEnglish ? 'ltr' : 'rtl'} className="space-y-4">
      {/* כותרת סקשן אנליטיקה עם נקודה אדומה ותיבת בחירת טווח כקפסולה */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-full bg-[#D81B45] ring-4 ring-[#D81B45]/20" />
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            {isEnglish ? 'Analytics and system performance' : 'אנליטיקה וביצועי מערכת'}
          </h2>
        </div>

        <div className="relative">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            style={{ colorScheme: isDark ? 'dark' : 'light' }}
            aria-label={isEnglish ? 'Analytics time range' : 'טווח זמן לאנליטיקה'}
            className="cursor-pointer appearance-none rounded-full border border-slate-200 bg-white py-1.5 pe-8 ps-4 text-xs font-semibold text-[#0F172A] shadow-xs transition hover:border-[#D81B45]/40 hover:bg-slate-50 focus:border-[#D81B45] focus:outline-none focus:ring-2 focus:ring-[#D81B45]/20 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:hover:border-[#D81B45]/50 dark:hover:bg-[#1D2840]"
          >
            <option value={7} className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
              {isEnglish ? 'Last 7 days' : '7 ימים אחרונים'}
            </option>
            <option value={14} className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
              {isEnglish ? 'Last 14 days' : '14 ימים אחרונים'}
            </option>
            <option value={30} className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
              {isEnglish ? 'Last 30 days' : '30 ימים אחרונים'}
            </option>
            <option value={90} className="bg-white text-[#0F172A] dark:bg-[#161F33] dark:text-white">
              {isEnglish ? 'Last 90 days' : '90 ימים אחרונים'}
            </option>
          </select>
          <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-[10px] text-slate-400">
            ▼
          </span>
        </div>
      </div>

      {/* גריד 4 הגרפים */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* גרף 1: מגמת הרשמות */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33]">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800/60">
            <div>
              <h3 className="font-bold text-[#0F172A] dark:text-white">
                {isEnglish ? `Registration trend (${days} days)` : `מגמת הרשמות (${days} ימים)`}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isEnglish
                  ? 'Daily tracking of new registrations and video views'
                  : 'מעקב יומי אחר נרשמים חדשים וצפיות בסרטונים'}
              </p>
            </div>
            {hasDailyStatsTrends && (
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                VideoDailyStat
              </span>
            )}
          </div>

          <div className="h-[280px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={260}>
              <AreaChart data={data.trends} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="signupsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartTheme.signupsStroke} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={chartTheme.signupsStroke} stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartTheme.viewsStroke} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={chartTheme.viewsStroke} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
                <XAxis
                  dataKey="date"
                  tick={chartTheme.axisTick}
                  axisLine={{ stroke: chartTheme.gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={chartTheme.axisTick}
                  axisLine={{ stroke: chartTheme.gridStroke }}
                  tickLine={false}
                />
                <Tooltip contentStyle={chartTheme.tooltipStyle} />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                  formatter={(value) => (
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {value}
                    </span>
                  )}
                />
                <Area
                  type="monotone"
                  dataKey="signups"
                  name={isEnglish ? 'Registrations' : 'הרשמות'}
                  stroke={chartTheme.signupsStroke}
                  fill="url(#signupsGradient)"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: chartTheme.signupsStroke }}
                  activeDot={{ r: 5 }}
                />
                {hasPeriodViews && (
                  <Area
                    type="monotone"
                    dataKey="views"
                    name={isEnglish ? 'Views' : 'צפיות'}
                    stroke={chartTheme.viewsStroke}
                    fill="url(#viewsGradient)"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: chartTheme.viewsStroke }}
                    activeDot={{ r: 5 }}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* גרף 2: התפלגות צפיות לפי קטגוריה (Donut Chart) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33]">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800/60">
            <div>
              <h3 className="font-bold text-[#0F172A] dark:text-white">
                {isCategoryFilteredByPeriod
                  ? (isEnglish
                      ? `Views by category (${days} days)`
                      : `התפלגות צפיות לפי קטגוריה (${days} ימים)`)
                  : (isEnglish
                      ? 'Views by category'
                      : 'התפלגות צפיות לפי קטגוריה')}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isEnglish
                  ? 'Distribution of views across website content categories'
                  : 'חלוקת היקף הצפיות לפי תחומי התוכן באתר'}
              </p>
            </div>
            {isCategoryFilteredByPeriod && (
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                VideoDailyStat
              </span>
            )}
          </div>

          {!hasCategoryData ? (
            <EmptyChartState text={isEnglish ? 'No views are currently linked to categories' : 'אין עדיין צפיות שמשויכות לקטגוריות'} />
          ) : (
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={260}>
                <PieChart>
                  <Pie
                    data={data.categories.map((category) => ({
                      ...category,
                      name: translateCategoryName(category.name, i18n.language),
                    }))}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={3}
                  >
                    {data.categories.map((entry, idx) => (
                      <Cell
                        key={entry.categoryId || entry.name || idx}
                        fill={getCategoryColor(entry.name, idx)}
                        stroke={chartTheme.pieStroke}
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={chartTheme.tooltipStyle}
                    formatter={(val, name) => [
                      isEnglish
                        ? `${Number(val).toLocaleString()} views`
                        : `${Number(val).toLocaleString()} צפיות`,
                      name,
                    ]}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                    formatter={(value) => (
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {value}
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* גרף 3: ביצועי קמפיינים */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33]">
          <div className="mb-4 border-b border-slate-100 pb-3 dark:border-slate-800/60">
            <h3 className="font-bold text-[#0F172A] dark:text-white">
              {isEnglish ? 'Campaign performance' : 'ביצועי קמפיינים'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isEnglish
                ? 'Comparison of impressions, clicks and conversion rate (CTR)'
                : 'השוואת חשיפות מול הקלקות ושיעור המרה (CTR)'}
            </p>
          </div>

          {data.campaigns.length === 0 ? (
            <EmptyChartState text={isEnglish ? 'No campaign data to display yet' : 'אין עדיין נתוני קמפיינים להצגה'} />
          ) : (
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={260}>
                <BarChart data={data.campaigns} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} />
                  <XAxis
                    dataKey="name"
                    tick={chartTheme.axisTick}
                    axisLine={{ stroke: chartTheme.gridStroke }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={chartTheme.axisTick}
                    axisLine={{ stroke: chartTheme.gridStroke }}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={chartTheme.tooltipStyle}
                    formatter={(value, name, props) => {
                      if ((name === 'הקלקות' || name === 'Clicks') && props?.payload?.ctr != null) {
                        return [`${Number(value).toLocaleString()} (CTR: ${props.payload.ctr}%)`, name];
                      }
                      return [Number(value).toLocaleString(), name];
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                    formatter={(value) => (
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {value}
                      </span>
                    )}
                  />
                  <Bar
                    dataKey="impressions"
                    name={isEnglish ? 'Impressions' : 'חשיפות'}
                    fill={chartTheme.impressionsFill}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="clicks"
                    name={isEnglish ? 'Clicks' : 'הקלקות'}
                    fill={chartTheme.clicksFill}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* גרף 4: 5 ערוצים מובילים – גרף עמודות אופקי עם שם הערוץ בתוך העמודה בצבע מנוגד */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33]">
          <div className="mb-4 border-b border-slate-100 pb-3 dark:border-slate-800/60">
            <h3 className="font-bold text-[#0F172A] dark:text-white">
              {isEnglish ? 'Top 5 channels' : '5 ערוצים מובילים'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isEnglish
                ? 'Channels with the highest view counts'
                : 'הערוצים בעלי כמות הצפיות הגבוהה ביותר'}
            </p>
          </div>

          {topChannelsData.length === 0 ? (
            <EmptyChartState text={isEnglish ? 'No channel data to display yet' : 'אין עדיין נתוני ערוצים להצגה'} />
          ) : (
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={260}>
                <BarChart
                  data={topChannelsData}
                  layout="vertical"
                  margin={{ top: 5, right: 55, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={chartTheme.axisTick}
                    axisLine={{ stroke: chartTheme.gridStroke }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    hide
                  />
                  <Tooltip
                    contentStyle={chartTheme.tooltipStyle}
                    formatter={(val) => [
                      isEnglish
                        ? `${Number(val).toLocaleString()} views`
                        : `${Number(val).toLocaleString()} צפיות`,
                      isEnglish ? 'Views' : 'צפיות',
                    ]}
                  />
                  <Bar
                    dataKey="viewsValue"
                    name={isEnglish ? 'Views' : 'צפיות'}
                    fill={chartTheme.channelsFill}
                    radius={[0, 8, 8, 0]}
                    barSize={30}
                  >
                    <LabelList
                      dataKey="name"
                      content={renderChannelBarLabel(topChannelsData, isDark)}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
