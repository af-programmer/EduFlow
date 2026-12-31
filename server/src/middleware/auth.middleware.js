const authService = require('../services/auth.service');
const AppError = require('../utils/AppError');

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Access denied. No token provided.', 401));
  }

  try {
    req.user = await authService.authenticateToken(authHeader.split(' ')[1]);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Token expired. Please login again.', 401));
    }
    if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
      return next(new AppError('Invalid token.', 401));
    }
    next(err);
  }
}

module.exports = authMiddleware;
