import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Branch from '../models/Branch.js';
export async function auth(req, res, next) {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null;
  if (!token) return res.status(401).json({ message: 'Authentication required' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
  if (!['OWNER', 'CASHIER', 'BRANCH'].includes(req.user.role))
    return res.status(401).json({ message: 'Please sign in again' });
  try {
    // A deactivated sub-branch is locked out immediately, even with a valid token.
    if (req.user.role === 'BRANCH') {
      const b = await Branch.findById(req.user.branch).select('active');
      if (!b || !b.active)
        return res.status(403).json({ message: 'This branch account is deactivated' });
    }
    next();
  } catch (e) {
    next(e);
  }
}
export function roles(...allowed) {
  return (req, res, next) =>
    allowed.includes(req.user.role) ? next() : res.status(403).json({ message: 'Access denied' });
}
export async function ownerBranchScope(req, res, next) {
  const branchId = req.query.branchId;
  if (req.user.role !== 'OWNER' || !branchId) return next();
  if (!mongoose.isValidObjectId(branchId))
    return res.status(400).json({ message: 'Invalid branch identifier' });
  const branch = await Branch.findOne({ _id: branchId, active: true }).select('_id');
  if (!branch) return res.status(404).json({ message: 'Branch not found or inactive' });
  req.selectedBranch = branch._id;
  next();
}
// Data isolation: a sub-branch only sees its own records, main-branch users only see
// main-branch records (records with no `branch` value, which includes all old data).
export const branchScope = (req) => ({
  branch:
    req.user.role === 'BRANCH'
      ? new mongoose.Types.ObjectId(req.user.branch)
      : req.selectedBranch || null,
});
