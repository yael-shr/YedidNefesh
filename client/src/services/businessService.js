import api from './api';

// 1. הקמת פרופיל עסקי למפרסם (BusinessProfile)
export const createBusinessProfile = async (profileData) => {
  const response = await api.post('/business-profiles', profileData);
  return response.data.data;
};

// 2. יצירת קמפיין פרסומי חדש (נוצר בסטטוס pending)
export const createCampaign = async (campaignData) => {
  const response = await api.post('/campaigns', campaignData);
  return response.data.data;
};

// 3. שליפת כל הקמפיינים של המפרסם המחובר
export const getMyCampaigns = async () => {
  const response = await api.get('/campaigns/my');
  return response.data.data;
};

// 4. שליפת קטגוריות זמינות לפילוח קהל יעד (AI)
export const getCategories = async () => {
  const response = await api.get('/categories');
  return response.data?.data ?? response.data;
};

// 5. דיווח אירוע חשיפה או הקלקה (חיוב אטומי בשרת)
export const trackAdEvent = async (campaignId, eventType) => {
  const response = await api.post(`/campaigns/${campaignId}/events`, { eventType });
  return response.data.data;
};

// 6. שליפת מודעות Pre-roll ובאנר מלווה מותאמות לסרטון
export const getPreRollAds = async ({
  videoId,
  videoCategoryId,
  limit = 2,
  excludeIds,
} = {}) => {
  const response = await api.get('/ads/preroll', {
    params: {
      ...(videoId && { videoId }),
      ...(videoCategoryId && { videoCategoryId }),
      limit,
      ...(excludeIds && { excludeIds }),
    },
  });
  return response.data.data;
};

// 7. עריכת קמפיין (בשרת חוזר לסטטוס pending לאישור מנהל מחדש)
export const updateCampaign = async (campaignId, payload) => {
  const response = await api.put(`/campaigns/${campaignId}`, payload);
  return response.data.data;
};

// 8. מחיקת קמפיין
export const deleteCampaign = async (campaignId) => {
  const response = await api.delete(`/campaigns/${campaignId}`);
  return response.data.data;
};