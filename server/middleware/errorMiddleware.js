export const notFound = (req, res, next) => {
  res.status(404);
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.code = 'NOT_FOUND';
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  const defaultCode = statusCode === 404 ? 'NOT_FOUND' : 'INTERNAL_SERVER_ERROR';

  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || defaultCode,
      message: err.message || 'שגיאת שרת פנימית',
      details: err.details || [],
    },
  });
};