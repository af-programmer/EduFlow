const rolloverService = require('../services/rollover.service');
const executionService = require('../services/rolloverExecution.service');
const approvalService = require('../services/approval.service');
const asyncWrapper = require('../utils/asyncWrapper');
const t = require('../locales/he');

const respond = (action) => asyncWrapper(async (req, res) => {
  res.json({ success: true, data: await action(req) });
});

const getOverview    = respond(() => rolloverService.getOverview());
const createPlan     = respond((req) => rolloverService.createPlan(req.user.id));
const cancelPlan     = respond(() => rolloverService.cancelPlan());
const updateSettings = respond((req) => rolloverService.updateSettings(req.user, req.body));
const addClass       = respond((req) => rolloverService.addClass(req.user, req.body));
const renameClass    = respond((req) => rolloverService.renameClass(req.user, Number(req.params.id), req.body.name));
const removeClass    = respond((req) => rolloverService.removeClass(req.user, Number(req.params.id)));
const setStudent     = respond((req) => rolloverService.setStudent(req.user, Number(req.params.studentId), req.body));
const clearStudent   = respond((req) => rolloverService.clearStudent(req.user, Number(req.params.studentId)));
const setAssignment  = respond((req) => rolloverService.setAssignment(req.user, Number(req.params.id), Number(req.params.teacherId), req.body));
const execute        = respond((req) => executionService.execute(req.user.id, req.body));
const undo           = respond((req) => executionService.undo(req.user.id, req.body));
const nameCohort     = respond((req) => rolloverService.nameCohort(Number(req.params.graduationYear), req.body.name));

const submitPlan = asyncWrapper(async (req, res) => {
  const { overview, notification } = await rolloverService.submitPlan();
  req.app.locals.notifNS?.to('role:admin').emit('notification', { ...notification, created_at: new Date().toISOString() });
  res.json({ success: true, data: overview });
});

const sendCode = asyncWrapper(async (req, res) => {
  await approvalService.sendCode(req.user.id);
  res.json({ success: true, message: t.success.otpSent });
});

module.exports = {
  getOverview, createPlan, cancelPlan, submitPlan, updateSettings, addClass, renameClass, removeClass,
  setStudent, clearStudent, setAssignment, sendCode, execute, undo, nameCohort,
};
