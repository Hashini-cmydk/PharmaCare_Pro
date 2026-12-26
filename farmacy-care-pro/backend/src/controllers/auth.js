import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { audit } from '../utils/audit.js';
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  username: u.username,
  role: u.role,
  branch: u.branch?._id || u.branch || null,
  branchName: u.branch?.name || null,
});
export async function registerCashier(req, res) {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ message: 'A name and valid email are required' });
  if (password.length < 8)
    return res.status(400).json({ message: 'Password must be at least 8 characters' });

  try {
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role: 'CASHIER',
    });
    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name, email: user.email, branch: null },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    );
    return res.status(201).json({ token, user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ message: 'That email is already in use' });
    throw error;
  }
}

export async function login(req, res) {
  // Accepts an email (main branch staff) or a username (sub-branches).
  const identifier = String(req.body.identifier || req.body.email || '')
    .trim()
    .toLowerCase();
  const { password } = req.body;
  const branchId = req.body.branchId ? String(req.body.branchId) : null;
  if (!identifier || !password)
    return res.status(400).json({ message: 'Email/username and password are required' });
  const u = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] }).populate(
    'branch',
    'name active',
  );
  if (!u) return res.status(401).json({ message: 'Invalid email or password' });
  if (u.lockedUntil && u.lockedUntil > Date.now())
    return res.status(423).json({ message: 'Account temporarily locked. Try again later.' });
  const ok = await bcrypt.compare(password, u.password);
  if (!ok) {
    u.failedAttempts++;
    if (u.failedAttempts >= 5) {
      u.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      u.failedAttempts = 0;
    }
    await u.save();
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  // Keep existing administrator accounts usable while retiring the legacy role.
  if (u.role === 'ADMIN') u.role = u.branch ? 'BRANCH' : 'CASHIER';
  if (u.role === 'BRANCH' && (!u.branch || !u.branch.active))
    return res.status(403).json({ message: 'This branch account is deactivated' });
  if (branchId && (u.role !== 'BRANCH' || String(u.branch?._id) !== branchId))
    return res.status(403).json({ message: 'These credentials do not belong to the selected branch' });
  u.failedAttempts = 0;
  u.lockedUntil = null;
  await u.save();
  const token = jwt.sign(
    {
      id: u._id,
      role: u.role,
      name: u.name,
      email: u.email,
      branch: u.branch?._id || null,
    },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
  res.json({ token, user: publicUser(u) });
}

export async function listUsers(req, res) {
  const users = await User.find()
    .select('-password -failedAttempts -lockedUntil')
    .populate('branch', 'name')
    .sort({ createdAt: 1 });
  res.json(
    users.map((user) => {
      const result = publicUser(user);
      if (result.role === 'ADMIN') result.role = user.branch ? 'BRANCH' : 'CASHIER';
      return result;
    }),
  );
}

export async function createCashier(req, res) {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ message: 'A name and valid email are required' });
  if (password.length < 8)
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  try {
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role: 'CASHIER',
    });
    await audit(req.user, 'CREATE', 'USER', user._id, `${name} (${email})`);
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'That email is already in use' });
    throw error;
  }
}

export async function resetCashierPassword(req, res) {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ message: 'Invalid user identifier' });
  const password = String(req.body.password || '');
  if (password.length < 8)
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  const user = await User.findOne({ _id: req.params.id, role: 'CASHIER' });
  if (!user) return res.status(404).json({ message: 'Cashier account not found' });
  user.password = await bcrypt.hash(password, 12);
  user.failedAttempts = 0;
  user.lockedUntil = null;
  await user.save();
  await audit(req.user, 'RESET_PASSWORD', 'USER', user._id, user.email);
  res.json({ message: 'Cashier password updated' });
}
export async function me(req, res) {
  const u = await User.findById(req.user.id).select('-password').populate('branch', 'name');
  res.json({ user: publicUser(u) });
}
