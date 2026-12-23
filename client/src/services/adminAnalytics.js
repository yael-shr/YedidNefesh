import api from './api';

const requestAnalytics = async (path, params = {}) => {
  const normalizedParams =
    typeof params === 'number' ? { days: params } : params;

  const response = await api.get(`/admin/analytics${path}`, {
    params: normalizedParams,
  });

  const payload = response?.data ?? response;
  return {
    data: payload?.data ?? payload,
    meta: payload?.meta ?? null,
  };
};

export const fetchAdminAnalytics = async (params = {}) => {
  const [trendsRes, categoriesRes, topChannelsRes, campaignsRes] =
    await Promise.all([
      requestAnalytics('/trends', params),
      requestAnalytics('/categories', params),
      requestAnalytics('/top-channels', params),
      requestAnalytics('/campaigns', params),
    ]);

  return {
    trends: trendsRes.data,
    trendsMeta: trendsRes.meta,
    categories: categoriesRes.data,
    topChannels: topChannelsRes.data,
    campaigns: campaignsRes.data,
  };
};