const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const classesController = require('../controllers/classes.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/roles.middleware');
const { audit } = require('../middleware/audit.middleware');
const t = require('../locales/he');

const rolloverLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, message: t.errors.tooManyRollovers },
});

router.use(authMiddleware);

// Year rollover - admin only (must be before /:id)
router.post('/rollover/otp', requireRoles('admin'), rolloverLimiter, classesController.requestOtp);
router.get('/rollover/preview', requireRoles('admin'), classesController.previewRollover);
router.post('/rollover/execute', requireRoles('admin'), rolloverLimiter, audit('execute', 'year_rollover'), classesController.executeRollover);

// Student management - secretary + admin only (must be before /:id)
router.post('/students', requireRoles('secretary', 'admin'), audit('create', 'student'), classesController.createStudent);
router.get('/graduates', requireRoles('admin', 'secretary'), audit('view', 'graduates'), classesController.getGraduates);
router.get('/students/:studentId/grade-archives', requireRoles('admin', 'secretary'), audit('view', 'grade_archive', 'studentId'), classesController.getArchivedGrades);

router.put('/students/:studentId', requireRoles('secretary', 'admin'), audit('update', 'student', 'studentId'), classesController.updateStudent);
router.delete('/students/:studentId', requireRoles('secretary', 'admin'), audit('delete', 'student', 'studentId'), classesController.deleteStudent);

router.get('/', classesController.getAll);
router.get('/:id', classesController.authorizeClassAccess, audit('view', 'class_students'), classesController.getById);
router.get('/:id/students', classesController.authorizeClassAccess, audit('view', 'class_students'), classesController.getStudents);

module.exports = router;
