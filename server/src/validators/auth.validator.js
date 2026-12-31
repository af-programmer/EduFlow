const Joi = require('joi');

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const resetPasswordSchema = Joi.object({
  userId: Joi.number().integer().positive().required(),
  newPassword: Joi.string().min(8).required(),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().min(1).required(),
  newPassword: Joi.string().min(8).required(),
});

const verifyPasswordSchema = Joi.object({
  password: Joi.string().min(1).required(),
});

module.exports = { loginSchema, resetPasswordSchema, changePasswordSchema, verifyPasswordSchema };
