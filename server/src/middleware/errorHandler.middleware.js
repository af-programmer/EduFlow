const logger = require('../config/logger');
const t = require('../locales/he');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message    = err.statusCode ? err.message : t.errors.server;

  if (err.code === 'ER_DUP_ENTRY')         { statusCode = 409; message = t.errors.duplicate; }
  if (err.code === 'ER_NO_REFERENCED_ROW_2'){ statusCode = 400; message = t.errors.missingReference; }
  if (err.name === 'MulterError')           { statusCode = 400; message = err.message; }
  if (err.name === 'JsonWebTokenError')     { statusCode = 401; message = t.errors.invalidToken; }
  if (err.name === 'TokenExpiredError')     { statusCode = 401; message = t.errors.tokenExpired; }

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      message: err.message,
      stack:   err.stack,
      method:  req.method,
      path:    req.path,
      userId:  req.user?.id,
    });
  } else {
    logger.warn('Client error', { statusCode, message, method: req.method, path: req.path });
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

module.exports = errorHandler;
