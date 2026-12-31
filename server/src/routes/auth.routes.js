const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/roles.middleware');
const { audit } = require('../middleware/audit.middleware');
const { validate } = require('../middleware/validate.middleware');
const { authLimiter } = require('../middleware/rateLimiter.middleware');
const { loginSchema, resetPasswordSchema, changePasswordSchema, verifyPasswordSchema } = require('../validators/auth.validator');

router.post('/login', authLimiter, validate(loginSchema), audit('login', 'user'), authController.login);
router.post('/logout', authMiddleware, authController.logout);
router.post('/reset-password', authMiddleware, requireRoles('admin'), validate(resetPasswordSchema), audit('reset_password', 'user'), authController.resetPassword);
router.put('/change-password', authMiddleware, validate(changePasswordSchema), authController.changePassword);
router.post('/verify-password', authMiddleware, validate(verifyPasswordSchema), authController.verifyPassword);
router.get('/me', authMiddleware, authController.me);

module.exports = router;
