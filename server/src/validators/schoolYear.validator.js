const Joi = require('joi');

const id = Joi.number().integer().positive();
const className = Joi.string().trim().max(50);
const cohortName = Joi.string().trim().max(20);

const settingsSchema = Joi.object({
  to_start_year: Joi.number().integer().required(),
  cohort_name:   cohortName.allow('', null),
});

const addClassSchema = Joi.object({ name: className.required(), grade_level_id: id.required() });
const renameClassSchema = Joi.object({ name: className.required() });

const studentSchema = Joi.object({
  action:          Joi.string().valid('place', 'left').required(),
  target_class_id: Joi.when('action', { is: 'place', then: id.required(), otherwise: Joi.any().strip() }),
  note:            Joi.string().trim().max(255).allow('', null),
});

const assignmentSchema = Joi.object({
  kind:     Joi.string().valid('class', 'homeroom').required(),
  assigned: Joi.boolean().required(),
});

const approval = { password: Joi.string().required(), otp: Joi.string().pattern(/^\d{6}$/).required() };
const executeSchema = Joi.object({ ...approval, fingerprint: Joi.string().required() });
const undoSchema = Joi.object(approval);

const cohortSchema = Joi.object({ name: cohortName.required() });

module.exports = {
  settingsSchema, addClassSchema, renameClassSchema, studentSchema, assignmentSchema, executeSchema, undoSchema, cohortSchema,
};
