import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import Report from '../models/Advertising/Report.js'; // התאימי לנתיב האמיתי אצלך

const router = express.Router();

// POST /api/v1/reports
router.post('/', protect, async (req, res, next) => {
  try {
    const { targetType, targetId, reason, details } = req.body;

    if (!['video', 'channel'].includes(targetType) || !targetId || !reason?.trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'חסרים פרטים תקינים ליצירת הדיווח (targetType, targetId, reason)' },
      });
    }

    const report = await Report.create({
      reporterId: req.user._id,
      targetType,
      targetId,
      reason: reason.trim(),
      details: details?.trim() || '',
      status: 'pending',
    });

    return res.status(201).json({
      success: true,
      data: { report },
    });
  } catch (err) {
    next(err);
  }
});

export default router;