import { Router } from 'express';
import {
  createBusinessProfile,
  createCampaign,
  getMyCampaigns,
  trackAdEvent,
} from '../controllers/advertiserController.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

// הפעלת פרופיל עסקי
router.post('/business-profiles', protect, createBusinessProfile);

// יצירת קמפיין חדש
router.post('/campaigns', protect, createCampaign);

// שליפת הקמפיינים שלי — לשמור תמיד מעל כל נתיב עם /:id
router.get('/campaigns/my', protect, getMyCampaigns);

// דיווח חשיפה או קליק (מאפשר גם לצופה לא מחובר דרך optionalAuth)
router.post('/campaigns/:id/events', optionalAuth, trackAdEvent);

// לאחר שנוסיף את getPreRollAds ב-advertiserController.js:
// router.get('/ads/preroll', optionalAuth, getPreRollAds);

export default router;