const express = require('express');
const router = express.Router();
const classesController = require('../controllers/classes.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/roles.middleware');
const { audit } = require('../middleware/audit.middleware');

router.use(authMiddleware);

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
