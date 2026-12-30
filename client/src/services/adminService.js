import api from './api';

// שליפת קמפיינים ממתינים לאישור
export const getPendingCampaignsApi = async () => {
  const res = await api.get('/admin/campaigns?status=pending');
  return res.data;
};

// אישור או דחיית קמפיין
export const reviewCampaignApi = async (campaignId, status, rejectionReason = '') => {
  const res = await api.put(`/admin/campaigns/${campaignId}/review`, { status, rejectionReason });
  return res.data;
};

// שליפת דיווחים פתוחים
export const getPendingReportsApi = async () => {
  const res = await api.get('/admin/reports?status=pending');
  return res.data;
};

// טיפול בדיווח
export const resolveReportApi = async (reportId, action) => {
  const res = await api.put(`/admin/reports/${reportId}/resolve`, { action });
  return res.data;
};

// חסימה או שחרור משתמש
export const updateUserBlockStatusApi = async (userId, isBlocked, reason = '') => {
  const res = await api.put(`/admin/users/${userId}/status`, { isAccountBlocked: isBlocked, blockReasonDetails: reason });
  return res.data;
};