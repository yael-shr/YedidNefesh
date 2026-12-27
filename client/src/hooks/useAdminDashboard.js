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

  const fetchAdminData = useCallback(async () => {
    try {
      const [campaignsRes, reportsRes, usersRes, channelsRes] =
        await Promise.allSettled([
          api.get('/admin/campaigns?status=pending'),
          api.get('/admin/reports?status=pending'),
          api.get('/admin/users'),
          api.get('/admin/channels'),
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
        const usersData = getPayloadList(usersRes.value, 'users');
        setUsersList(Array.isArray(usersData) ? usersData : []);
      }

      if (channelsRes.status === 'fulfilled') {
        const channelsData = getPayloadList(channelsRes.value, 'channels');
        setChannelsList(Array.isArray(channelsData) ? channelsData : []);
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
      api.get('/admin/users'),
      api.get('/admin/channels'),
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
        const data = getPayloadList(usersRes.value, 'users');
        setUsersList(Array.isArray(data) ? data : []);
      }
      if (channelsRes.status === 'fulfilled') {
        const data = getPayloadList(channelsRes.value, 'channels');
        setChannelsList(Array.isArray(data) ? data : []);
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
  };
}
