import { Router } from 'express';
import {
  createBusinessProfile,
  createCampaign,
  getMyCampaigns,
  trackAdEvent,
  getPreRollAds,
  updateCampaignHandler,
  deleteCampaignHandler,
} from '../controllers/advertiserController.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

// הפעלת פרופיל עסקי
router.post('/business-profiles', protect, createBusinessProfile);

// יצירת קמפיין חדש
router.post('/campaigns', protect, createCampaign);

// שליפת הקמפיינים שלי — לשמור תמיד מעל כל נתיב עם /:id
router.get('/campaigns/my', protect, getMyCampaigns);

// שליפת מודעות Pre-roll לפני נגינת סרטון
router.get('/ads/preroll', optionalAuth, getPreRollAds);

// דיווח חשיפה או קליק (מאפשר גם לצופה לא מחובר דרך optionalAuth)
router.post('/campaigns/:id/events', optionalAuth, trackAdEvent);

// עריכת קמפיין (מחזיר ל-pending לאישור מנהל מחדש)
router.put('/campaigns/:id', protect, updateCampaignHandler);

// מחיקת קמפיין
router.delete('/campaigns/:id', protect, deleteCampaignHandler);

export default router;