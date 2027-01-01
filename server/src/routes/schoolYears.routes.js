const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const controller = require('../controllers/schoolYears.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/roles.middleware');
const { audit } = require('../middleware/audit.middleware');
const { validate } = require('../middleware/validate.middleware');
const schemas = require('../validators/schoolYear.validator');
const t = require('../locales/he');

const approvalLimiter = () => rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => String(req.user.id),
  message: { success: false, message: t.errors.tooManyRollovers },
});

router.use(authMiddleware);

// The secretary prepares the plan. Only the admin approves, undoes and names cohorts.
router.use('/rollover', requireRoles('admin', 'secretary'));
router.get('/rollover', controller.getOverview);
router.post('/rollover', audit('create', 'rollover_plan'), controller.createPlan);
router.delete('/rollover', audit('cancel', 'rollover_plan'), controller.cancelPlan);
router.put('/rollover/settings', validate(schemas.settingsSchema), controller.updateSettings);
router.post('/rollover/classes', validate(schemas.addClassSchema), controller.addClass);
router.put('/rollover/classes/:id', validate(schemas.renameClassSchema), controller.renameClass);
router.delete('/rollover/classes/:id', controller.removeClass);
router.put('/rollover/classes/:id/teachers/:teacherId', validate(schemas.assignmentSchema), controller.setAssignment);
router.put('/rollover/students/:studentId', validate(schemas.studentSchema), controller.setStudent);
router.delete('/rollover/students/:studentId', controller.clearStudent);
router.post('/rollover/submit', audit('submit', 'rollover_plan'), controller.submitPlan);

const adminOnly = requireRoles('admin');
router.post('/rollover/code', adminOnly, approvalLimiter(), controller.sendCode);
const attempts = approvalLimiter();
router.post('/rollover/execute', adminOnly, attempts, validate(schemas.executeSchema), audit('execute', 'year_rollover'), controller.execute);
router.post('/rollover/undo', adminOnly, attempts, validate(schemas.undoSchema), audit('undo', 'year_rollover'), controller.undo);
router.put('/cohorts/:graduationYear', adminOnly, validate(schemas.cohortSchema), audit('update', 'cohort', 'graduationYear'), controller.nameCohort);

module.exports = router;
