// =============================================================================
// ERROR HANDLER – Centralized Express error handler
// =============================================================================

/**
 * Global error handler. Must be registered last (after all routes).
 */
function errorHandler(err, req, res, next) {
  console.error('[ERROR]', err.message);

  // SQLite constraint errors
  if (err.code === 'SQLITE_CONSTRAINT') {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Resource already exists (duplicate key).' });
    }
    if (err.message.includes('FOREIGN KEY')) {
      return res.status(400).json({ error: 'Referenced resource does not exist.' });
    }
  }

  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
}

/**
 * 404 handler for unknown routes
 */
function notFound(req, res) {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
}

module.exports = { errorHandler, notFound };
