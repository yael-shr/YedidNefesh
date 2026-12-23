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

const COLORS = ['#1e3a8a', '#d97706', '#0f766e', '#6d28d9', '#be123c'];

function EmptyChartState({ text }) {
  return (
    <div className="flex h-72 items-center justify-center rounded-lg border border-dashed text-sm text-slate-500">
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
      <div dir="rtl" className="p-6 text-right text-slate-600">
        טוען נתוני אנליטיקה...
      </div>
    );
  }

  if (error) {
    return (
      <div
        dir="rtl"
        className="rounded-xl border border-red-200 bg-red-50 p-4 text-right text-red-700"
      >
        {error}
      </div>
    );
  }

  const trendsMeta = data.trendsMeta || {};
  const viewsSource = trendsMeta.viewsSource || 'videosTotalFallback';
  const hasPeriodViews =
    viewsSource === 'dailyStats' || viewsSource === 'videoViews';

  const categoriesSource = data.categoriesMeta?.source || 'videosTotalFallback';
  const isCategoryFilteredByPeriod = categoriesSource === 'dailyStats';

  const hasCategoryData = data.categories.some(
    (c) => Number(c?.value ?? c?.views) > 0
  );

  const topChannelsData = data.topChannels.map((ch) => ({
    ...ch,
    viewsValue: ch?.totalViews ?? ch?.score ?? 0,
  }));

  return (
    <div dir="rtl" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">אנליטיקה וביצועי מערכת</h2>

        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-lg border bg-white px-3 py-1.5 text-sm"
        >
          <option value={7}>7 ימים</option>
          <option value={14}>14 ימים</option>
          <option value={30}>30 ימים</option>
          <option value={90}>90 ימים</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">מגמת הרשמות ({days} ימים)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="signups"
                  name="הרשמות"
                  stroke="#1e3a8a"
                  fill="#93c5fd"
                />
                {hasPeriodViews && (
                  <Area
                    type="monotone"
                    dataKey="views"
                    name="צפיות"
                    stroke="#d97706"
                    fill="#fcd34d"
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">
            {isCategoryFilteredByPeriod
              ? `התפלגות צפיות לפי קטגוריה (${days} ימים)`
              : 'התפלגות צפיות לפי קטגוריה'}
          </h3>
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
                  >
                    {data.categories.map((entry, idx) => (
                      <Cell
                        key={entry.categoryId || entry.name}
                        fill={COLORS[idx % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">5 ערוצים מובילים</h3>
          {topChannelsData.length === 0 ? (
            <EmptyChartState text="אין עדיין נתוני ערוצים להצגה" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topChannelsData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={150} />
                  <Tooltip />
                  <Bar
                    dataKey="viewsValue"
                    name="צפיות"
                    fill="#0f766e"
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">ביצועי קמפיינים</h3>
          {data.campaigns.length === 0 ? (
            <EmptyChartState text="אין עדיין נתוני קמפיינים להצגה" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.campaigns}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip
                    formatter={(value, name, props) => {
                      if (name === 'הקלקות' && props?.payload?.ctr != null) {
                        return [`${value} (CTR: ${props.payload.ctr}%)`, name];
                      }
                      return [value, name];
                    }}
                  />
                  <Legend />
                  <Bar
                    dataKey="impressions"
                    name="חשיפות"
                    fill="#1e3a8a"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="clicks"
                    name="הקלקות"
                    fill="#d97706"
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