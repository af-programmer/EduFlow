const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const classesController = require('../controllers/classes.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/roles.middleware');

const rolloverLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many rollover attempts. Please try again later.' },
});

router.use(authMiddleware);

// Year rollover - admin only (must be before /:id)
router.post('/rollover/otp', requireRoles('admin'), rolloverLimiter, classesController.requestOtp);
router.get('/rollover/preview', requireRoles('admin'), classesController.previewRollover);
router.post('/rollover/execute', requireRoles('admin'), rolloverLimiter, classesController.executeRollover);

// Student management - secretary + admin only (must be before /:id)
router.post('/students', requireRoles('secretary', 'admin'), classesController.createStudent);
router.get('/graduates', requireRoles('admin', 'secretary'), classesController.getGraduates);
router.get('/students/:studentId/grade-archives', requireRoles('admin', 'secretary'), classesController.getArchivedGrades);

router.put('/students/:studentId', requireRoles('secretary', 'admin'), classesController.updateStudent);
router.delete('/students/:studentId', requireRoles('secretary', 'admin'), classesController.deleteStudent);

router.get('/', classesController.getAll);
router.get('/:id', classesController.getById);
router.get('/:id/students', classesController.authorizeClassAccess, classesController.getStudents);

module.exports = router;
