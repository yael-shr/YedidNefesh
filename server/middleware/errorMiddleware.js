import { logger } from '../utils/logger.js';

export const notFound = (req, res, next) => {
  res.status(404);
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.code = 'NOT_FOUND';
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  res.setHeader('x-request-id', req.requestId || 'unknown');
  // 1. תפיסת מפתח כפול ב-MongoDB (E11000) -> 409 CONFLICT
  if (err.code === 11000) {
    const duplicatedField = Object.keys(err.keyPattern || {})[0];
    let message = 'הערך שהוזן כבר קיים במערכת';

    if (duplicatedField === 'youtubeVideoId') {
      message = 'סרטון YouTube זה כבר קיים במערכת';
    } else if (duplicatedField === 'ownerId') {
      message = 'למשתמש זה כבר קיים ערוץ פעיל';
    }

    return res.status(409).json({
      success: false,
      error: {
        code: 'CONFLICT',
        message,
        details: duplicatedField ? [duplicatedField] : [],
      },
    });
  }

  // 2. שגיאות ולידציה או ObjectId לא תקין ב-Mongoose
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'נתוני הקלט אינם תקינים',
        details,
      },
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'מזהה משאב לא תקין',
        details: [],
      },
    });
  }

  // 3. שגיאות JWT (מפעיל רענון טוקן שקט ב-Frontend)
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'TOKEN_EXPIRED',
        message: 'פג תוקף ההתחברות',
        details: [],
      },
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'טוקן אימות לא תקין',
        details: [],
      },
    });
  }

  // 4. שמירה על הלוגיקה הקיימת שלך + תמיכה ב-err.statusCode מ-AppError
  const statusCode =
    err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  const defaultCode = statusCode === 404 ? 'NOT_FOUND' : 'INTERNAL_SERVER_ERROR';
  const isProduction = process.env.NODE_ENV === 'production';

  if (statusCode >= 500) {
    logger.error('Request failed', {
      message: err.message,
      stack: err.stack,
      statusCode,
      requestId: req.requestId,
    });
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: typeof err.code === 'string' ? err.code : defaultCode,
      message:
        isProduction && statusCode >= 500
          ? 'שגיאת שרת פנימית'
          : err.message || 'שגיאת שרת פנימית',
      details: err.details || [],
    },
  });
};

