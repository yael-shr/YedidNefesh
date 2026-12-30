import { useEffect, useState } from 'react';
import { fetchAdminAnalytics } from '../services/adminAnalytics';

const INITIAL_DATA = {
  trends: [],
  trendsMeta: null,
  categories: [],
  categoriesMeta: null,
  topChannels: [],
  campaigns: [],
};

export function useAdminAnalytics(days) {
  const [data, setData] = useState(INITIAL_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadAnalytics = async () => {
      setLoading(true);
      setError('');

      try {
        const result = await fetchAdminAnalytics({ days });
        if (!active) return;

        setData({
          trends: Array.isArray(result?.trends) ? result.trends : [],
          trendsMeta: result?.trendsMeta ?? result?.meta ?? null,
          categories: Array.isArray(result?.categories)
            ? result.categories
            : [],
          categoriesMeta: result?.categoriesMeta ?? null,
          topChannels: Array.isArray(result?.topChannels)
            ? result.topChannels
            : [],
          campaigns: Array.isArray(result?.campaigns)
            ? result.campaigns
            : [],
        });
      } catch (err) {
        if (!active) return;
        setError(
          err?.response?.data?.message ||
            'שגיאה בטעינת נתוני האנליטיקה מהשרת'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAnalytics();
    return () => {
      active = false;
    };
  }, [days]);

  return { data, loading, error };
}
