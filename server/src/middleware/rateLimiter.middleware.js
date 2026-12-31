const rateLimit = require('express-rate-limit');
const t = require('../locales/he');

const isDev = process.env.NODE_ENV !== 'production';

const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || (isDev ? 1000 : 100),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: t.errors.tooManyRequests },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 100 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: t.errors.tooManyLogins },
});

module.exports = { globalLimiter, authLimiter };
