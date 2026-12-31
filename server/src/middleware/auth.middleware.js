const authService = require('../services/auth.service');
const AppError = require('../utils/AppError');
const t = require('../locales/he');

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(t.errors.noToken, 401));
  }

  try {
    req.user = await authService.authenticateToken(authHeader.split(' ')[1]);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError(t.errors.tokenExpired, 401));
    }
    if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
      return next(new AppError(t.errors.invalidToken, 401));
    }
    next(err);
  }
}

module.exports = authMiddleware;
