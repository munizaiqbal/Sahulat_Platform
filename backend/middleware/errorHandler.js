export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A conflicting record already exists.',
    });
  }

  if (err.name === 'ValidationError') {
    const firstError = Object.values(err.errors || {})[0];
    return res.status(400).json({
      success: false,
      message: firstError?.message || 'Validation failed.',
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format.',
    });
  }

  if (statusCode >= 500) {
    console.error('[Sahulat API Error]', err.message);
  }

  return res.status(statusCode).json({
    success: false,
    code: err.code || undefined,
    message:
      statusCode >= 500 && err.code !== 'DB_NOT_CONFIGURED' && err.code !== 'CLOUDINARY_NOT_CONFIGURED'
        ? 'An unexpected server error occurred. Please try again.'
        : err.message,
  });
}
