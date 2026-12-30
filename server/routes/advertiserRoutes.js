import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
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
const adEventLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'יותר מדי אירועי פרסום. נסו שוב מאוחר יותר',
      details: [],
    },
  },
});

// הפעלת פרופיל עסקי
router.post('/business-profiles', protect, createBusinessProfile);

// יצירת קמפיין חדש
router.post('/campaigns', protect, createCampaign);

// שליפת הקמפיינים שלי — לשמור תמיד מעל כל נתיב עם /:id
router.get('/campaigns/my', protect, getMyCampaigns);

// שליפת מודעות Pre-roll לפני נגינת סרטון
router.get('/ads/preroll', optionalAuth, getPreRollAds);

// דיווח חשיפה או קליק (מאפשר גם לצופה לא מחובר דרך optionalAuth)
router.post('/campaigns/:id/events', adEventLimiter, optionalAuth, trackAdEvent);

// עריכת קמפיין (מחזיר ל-pending לאישור מנהל מחדש)
router.put('/campaigns/:id', protect, updateCampaignHandler);

// מחיקת קמפיין
router.delete('/campaigns/:id', protect, deleteCampaignHandler);

export default router;