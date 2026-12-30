import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';

const getPayloadList = (response, key) =>
  response?.data?.data?.[key] ||
  response?.data?.data ||
  response?.data ||
  [];

export function useAdminDashboard(showMessage) {
  const [campaigns, setCampaigns] = useState([]);
  const [reports, setReports] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [channelsList, setChannelsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usersPagination, setUsersPagination] = useState({
    page: 1,
    totalPages: 1,
  });
  const [channelsPagination, setChannelsPagination] = useState({
    page: 1,
    totalPages: 1,
  });

  const fetchAdminData = useCallback(async () => {
    try {
      const [campaignsRes, reportsRes, usersRes, channelsRes] =
        await Promise.allSettled([
          api.get('/admin/campaigns?status=pending'),
          api.get('/admin/reports?status=pending'),
          api.get('/admin/users', { params: { page: 1, limit: 8 } }),
          api.get('/admin/channels', { params: { page: 1, limit: 8 } }),
        ]);

      if (campaignsRes.status === 'fulfilled') {
        const campaignsData = getPayloadList(campaignsRes.value, 'campaigns');
        setCampaigns(Array.isArray(campaignsData) ? campaignsData : []);
      }

      if (reportsRes.status === 'fulfilled') {
        const reportsData = getPayloadList(reportsRes.value, 'reports');
        setReports(Array.isArray(reportsData) ? reportsData : []);
      }

      if (usersRes.status === 'fulfilled') {
        const payload = usersRes.value?.data?.data;
        setUsersList(Array.isArray(payload?.users) ? payload.users : []);
        setUsersPagination(payload?.pagination || { page: 1, totalPages: 1 });
      }

      if (channelsRes.status === 'fulfilled') {
        const payload = channelsRes.value?.data?.data;
        setChannelsList(Array.isArray(payload?.channels) ? payload.channels : []);
        setChannelsPagination(payload?.pagination || { page: 1, totalPages: 1 });
      }
    } catch {
      showMessage('error', 'שגיאה בטעינת נתוני הניהול מהשרת');
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get('/admin/campaigns?status=pending'),
      api.get('/admin/reports?status=pending'),
      api.get('/admin/users', { params: { page: 1, limit: 8 } }),
      api.get('/admin/channels', { params: { page: 1, limit: 8 } }),
    ]).then(([campaignsRes, reportsRes, usersRes, channelsRes]) => {
      if (!active) return;
      if (campaignsRes.status === 'fulfilled') {
        const data = getPayloadList(campaignsRes.value, 'campaigns');
        setCampaigns(Array.isArray(data) ? data : []);
      }
      if (reportsRes.status === 'fulfilled') {
        const data = getPayloadList(reportsRes.value, 'reports');
        setReports(Array.isArray(data) ? data : []);
      }
      if (usersRes.status === 'fulfilled') {
        const payload = usersRes.value?.data?.data;
        setUsersList(Array.isArray(payload?.users) ? payload.users : []);
        setUsersPagination(payload?.pagination || { page: 1, totalPages: 1 });
      }
      if (channelsRes.status === 'fulfilled') {
        const payload = channelsRes.value?.data?.data;
        setChannelsList(Array.isArray(payload?.channels) ? payload.channels : []);
        setChannelsPagination(payload?.pagination || { page: 1, totalPages: 1 });
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const reviewCampaign = useCallback(
    async (campaignId, status, reason) => {
      if (status === 'rejected' && !reason?.trim()) {
        showMessage('error', 'חובה להזין נימוק בעת דחיית קמפיין');
        return;
      }

      try {
        await api.put(`/admin/campaigns/${campaignId}/review`, {
          status,
          rejectionReason: status === 'rejected' ? reason : undefined,
        });
        setCampaigns((current) =>
          current.filter((campaign) => campaign._id !== campaignId)
        );
        showMessage(
          'success',
          status === 'approved'
            ? '✅ הקמפיין אושר בהצלחה ועלה לאוויר!'
            : '❌ הקמפיין נדחה ונשלחה הודעה למפרסם'
        );
      } catch (err) {
        showMessage(
          'error',
          err.response?.data?.error?.message || 'שגיאה בעדכון סטטוס הקמפיין'
        );
      }
    },
    [showMessage]
  );

  const resolveReport = useCallback(
    async (reportId, action) => {
      try {
        await api.put(`/admin/reports/${reportId}/resolve`, { action });
        setReports((current) =>
          current.filter((report) => report._id !== reportId)
        );
        showMessage('success', '⚖️ הדיווח טופל בהצלחה וסומן כסגור');
      } catch (err) {
        showMessage(
          'error',
          err.response?.data?.error?.message || 'שגיאה בטיפול בדיווח'
        );
      }
    },
    [showMessage]
  );

  const toggleUserBlock = useCallback(
    async (userId, currentBlockedState) => {
      const isAccountBlocked = !currentBlockedState;

      try {
        await api.put(`/admin/users/${userId}/status`, {
          isAccountBlocked,
          blockReasonDetails: isAccountBlocked
            ? 'חסימה יזומה ע"י מנהל המערכת'
            : null,
        });
        setUsersList((current) =>
          current.map((user) =>
            user._id === userId ? { ...user, isAccountBlocked } : user
          )
        );
        showMessage(
          'success',
          isAccountBlocked
            ? '🚫 המשתמש נחסם בהצלחה מגישה למערכת'
            : '✅ החסימה הוסרה והמשתמש הוחזר לפעילות'
        );
      } catch (err) {
        showMessage(
          'error',
          err.response?.data?.error?.message || 'שגיאה בעדכון סטטוס המשתמש'
        );
      }
    },
    [showMessage]
  );

  const toggleChannelBlock = useCallback(
    async (channelId, currentBlockedState) => {
      const isBlocked = !currentBlockedState;

      try {
        await api.put(`/admin/channels/${channelId}/status`, {
          isBlocked,
          blockedReason: isBlocked
            ? 'חסימת ערוץ יזומה ע"י מנהל המערכת בגין הפרת כללים'
            : null,
        });
        setChannelsList((current) =>
          current.map((channel) =>
            channel._id === channelId ? { ...channel, isBlocked } : channel
          )
        );
        showMessage(
          'success',
          isBlocked
            ? '🚫 הערוץ נחסם בהצלחה והורד מפעילות'
            : '✅ חסימת הערוץ הוסרה והוא הוחזר לפעילות'
        );
      } catch (err) {
        showMessage(
          'error',
          err.response?.data?.error?.message || 'שגיאה בעדכון סטטוס הערוץ'
        );
      }
    },
    [showMessage]
  );

  const loadMoreUsers = useCallback(async () => {
    if (usersPagination.page >= usersPagination.totalPages) return;
    const nextPage = usersPagination.page + 1;

    try {
      const response = await api.get('/admin/users', {
        params: { page: nextPage, limit: 8 },
      });
      const payload = response?.data?.data;
      const nextUsers = Array.isArray(payload?.users) ? payload.users : [];
      setUsersList((current) => {
        const existingIds = new Set(current.map((user) => String(user._id)));
        return [
          ...current,
          ...nextUsers.filter((user) => !existingIds.has(String(user._id))),
        ];
      });
      setUsersPagination(payload?.pagination || {
        page: nextPage,
        totalPages: nextPage,
      });
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.error?.message || 'שגיאה בטעינת משתמשים נוספים'
      );
    }
  }, [showMessage, usersPagination]);

  const loadMoreChannels = useCallback(async () => {
    if (channelsPagination.page >= channelsPagination.totalPages) return;
    const nextPage = channelsPagination.page + 1;

    try {
      const response = await api.get('/admin/channels', {
        params: { page: nextPage, limit: 8 },
      });
      const payload = response?.data?.data;
      const nextChannels = Array.isArray(payload?.channels)
        ? payload.channels
        : [];
      setChannelsList((current) => {
        const existingIds = new Set(
          current.map((channel) => String(channel._id))
        );
        return [
          ...current,
          ...nextChannels.filter(
            (channel) => !existingIds.has(String(channel._id))
          ),
        ];
      });
      setChannelsPagination(payload?.pagination || {
        page: nextPage,
        totalPages: nextPage,
      });
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.error?.message || 'שגיאה בטעינת ערוצים נוספים'
      );
    }
  }, [channelsPagination, showMessage]);

  return {
    campaigns,
    reports,
    usersList,
    channelsList,
    loading,
    fetchAdminData,
    reviewCampaign,
    resolveReport,
    toggleUserBlock,
    toggleChannelBlock,
    usersPagination,
    channelsPagination,
    loadMoreUsers,
    loadMoreChannels,
  };
}
