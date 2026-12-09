const { normalizeClientIp } = require('./securityService');

async function logAudit(db, { req = null, actorEmail = 'anonymous', actorRole = 'unknown', action, target = '', details = '' }) {
  try {
    if (!db) return;
    const ip = req ? normalizeClientIp(req) : '';
    await db.collection('audit_logs').insertOne({
      actorEmail,
      actorRole,
      action,
      target,
      details,
      ip,
      createdAt: new Date(),
    });
  } catch {
    // Audit logging should never crash the main request
  }
}

module.exports = { logAudit };
