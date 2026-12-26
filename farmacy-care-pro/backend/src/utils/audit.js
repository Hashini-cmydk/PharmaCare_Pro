import AuditLog from '../models/AuditLog.js';
export async function audit(user, action, entity, entityId, details = '', branchOverride) {
  try {
    await AuditLog.create({
      user: user?._id || user?.id,
      action,
      entity,
      entityId: String(entityId || ''),
      details,
      branch: branchOverride || (user?.role === 'BRANCH' ? user.branch : null),
    });
  } catch (e) {
    console.error('audit failed', e.message);
  }
}
