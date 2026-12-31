const authService = require('../services/auth.service');
const asyncWrapper = require('../utils/asyncWrapper');
const t = require('../locales/he');

const login = asyncWrapper(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  req.user = result.user; // identifies the user for the audit log
  res.json({ success: true, ...result });
});

const logout = asyncWrapper(async (req, res) => {
  res.json({ success: true, message: t.success.loggedOut });
});

const resetPassword = asyncWrapper(async (req, res) => {
  const { userId, newPassword } = req.body;
  await authService.resetPassword(userId, newPassword);
  res.json({ success: true, message: t.success.passwordReset });
});

const me = asyncWrapper(async (req, res) => {
  res.json({ success: true, user: req.user });
});

const changePassword = asyncWrapper(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user.id, currentPassword, newPassword);
  res.json({ success: true, message: t.success.passwordChanged });
});

const verifyPassword = asyncWrapper(async (req, res) => {
  const { password } = req.body;
  await authService.verifyPassword(req.user.id, password);
  res.json({ success: true });
});

module.exports = { login, logout, resetPassword, me, changePassword, verifyPassword };
