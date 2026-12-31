const AppError = require('../utils/AppError');
const t = require('../locales/he');

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(t.errors.noToken, 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(t.errors.accessDenied, 403));
    }
    next();
  };
}

module.exports = { requireRoles };
