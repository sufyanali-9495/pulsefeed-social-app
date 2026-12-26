/**
 * Handles unknown API routes consistently.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error handler returning clean JSON error responses.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Request payload is too large. Please upload a smaller image (under 1.5 MB).',
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource ID format.' });
  }

  if (err.name === 'ValidationError') {
    const firstMessage = Object.values(err.errors)[0]?.message || 'Validation failed.';
    return res.status(400).json({ error: firstMessage });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    const label = field.includes('email') ? 'Email' : 'Username';
    return res.status(409).json({ error: `${label} is already registered.` });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[API Error]', err);
  }

  const status = err.statusCode || 500;
  return res.status(status).json({
    error: status < 500 ? err.message : 'Something went wrong on the server. Please try again.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
