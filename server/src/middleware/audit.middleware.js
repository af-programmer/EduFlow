const auditLogDAL = require('../dal/auditLog.dal');

// Records who did what to which record, once the request has succeeded.
// Personal details themselves are deliberately not copied into the log.
function audit(action, entity, idParam = 'id') {
  return (req, res, next) => {
    const entityId = req.params[idParam];
    res.on('finish', () => {
      if (res.statusCode >= 400) return;
      auditLogDAL.log({
        userId: req.user?.id,
        action,
        entity,
        entityId,
        ipAddress: req.ip,
        userAgent: req.get('user-agent')?.slice(0, 255),
      });
    });
    next();
  };
}

module.exports = { audit };
