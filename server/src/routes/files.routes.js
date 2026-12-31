const express = require('express');
const router = express.Router();
const filesController = require('../controllers/files.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { audit } = require('../middleware/audit.middleware');

router.get('/:name', authMiddleware, audit('view', 'file', 'name'), filesController.getFile);

module.exports = router;
