const filesService = require('../services/files.service');
const asyncWrapper = require('../utils/asyncWrapper');
const AppError = require('../utils/AppError');
const t = require('../locales/he');

const getFile = asyncWrapper(async (req, res, next) => {
  const filePath = await filesService.getFilePath(req.params.name, req.user);
  res.setHeader('Cache-Control', 'private, no-store');
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) next(new AppError(t.errors.fileNotFound, 404));
  });
});

module.exports = { getFile };
