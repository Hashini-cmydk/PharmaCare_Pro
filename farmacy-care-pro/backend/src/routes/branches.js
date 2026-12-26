import { Router } from 'express';
import bcrypt from 'bcryptjs';
import Branch from '../models/Branch.js';
import User from '../models/User.js';
import Medicine from '../models/Medicine.js';
import Sale from '../models/Sale.js';
import { auth, roles } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';
const r = Router();
// Only main-branch staff can create / manage sub-branches.
r.use(auth, roles('OWNER'));

const USERNAME_RX = /^[a-z0-9._-]{3,30}$/;
const bad = (res, message, status = 400) => res.status(status).json({ message });
const branchEmail = (username) => `${username}@branch.pharmacarepro.local`;
const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

async function stats(branchIds) {
  const [meds, low, sales] = await Promise.all([
    Medicine.aggregate([
      { $match: { active: true, branch: { $in: branchIds } } },
      { $group: { _id: '$branch', count: { $sum: 1 } } },
    ]),
    Medicine.aggregate([
      {
        $match: {
          active: true,
          branch: { $in: branchIds },
          $expr: { $lte: ['$quantity', '$reorderLevel'] },
        },
      },
      { $group: { _id: '$branch', count: { $sum: 1 } } },
    ]),
    Sale.aggregate([
      { $match: { branch: { $in: branchIds }, createdAt: { $gte: startOfToday() } } },
      { $group: { _id: '$branch', total: { $sum: '$total' }, count: { $sum: 1 } } },
    ]),
  ]);
  const pick = (arr, id) => arr.find((x) => String(x._id) === String(id));
  return (id) => ({
    medicines: pick(meds, id)?.count || 0,
    lowStock: pick(low, id)?.count || 0,
    todaySales: pick(sales, id)?.total || 0,
    todayTransactions: pick(sales, id)?.count || 0,
  });
}

r.get('/', async (req, res) => {
  const branches = await Branch.find().populate('user', 'username').sort({ createdAt: -1 });
  const get = await stats(branches.map((b) => b._id));
  res.json(
    branches.map((b) => ({
      _id: b._id,
      name: b.name,
      address: b.address,
      contactNumber: b.contactNumber,
      active: b.active,
      username: b.user?.username || '',
      createdAt: b.createdAt,
      ...get(b._id),
    })),
  );
});

r.post('/', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name) return bad(res, 'Branch name is required');
  if (!USERNAME_RX.test(username))
    return bad(res, 'Username must be 3-30 characters: letters, numbers, dot, dash or underscore');
  if (password.length < 8) return bad(res, 'Password must be at least 8 characters');
  if (await User.findOne({ $or: [{ username }, { email: username }] }))
    return bad(res, 'That username is already taken', 409);

  const branch = await Branch.create({
    name,
    address: req.body.address,
    contactNumber: req.body.contactNumber,
    createdBy: req.user.id,
  });
  try {
    const user = await User.create({
      name,
      username,
      email: branchEmail(username),
      password: await bcrypt.hash(password, 12),
      role: 'BRANCH',
      branch: branch._id,
    });
    branch.user = user._id;
    await branch.save();
  } catch (e) {
    await Branch.findByIdAndDelete(branch._id); // roll back
    throw e;
  }
  await audit(req.user, 'CREATE', 'BRANCH', branch._id, `${name} (${username})`);
  res.status(201).json({ _id: branch._id, name, username });
});

r.put('/:id', async (req, res) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) return bad(res, 'Branch not found', 404);
  const { name, address, contactNumber, active } = req.body;
  if (name !== undefined) {
    if (!String(name).trim()) return bad(res, 'Branch name is required');
    branch.name = String(name).trim();
  }
  if (address !== undefined) branch.address = address;
  if (contactNumber !== undefined) branch.contactNumber = contactNumber;
  if (active !== undefined) branch.active = Boolean(active);

  const user = await User.findById(branch.user);
  if (req.body.username !== undefined && user) {
    const username = String(req.body.username).trim().toLowerCase();
    if (username !== user.username) {
      if (!USERNAME_RX.test(username)) return bad(res, 'Invalid username format');
      if (await User.findOne({ $or: [{ username }, { email: username }], _id: { $ne: user._id } }))
        return bad(res, 'That username is already taken', 409);
      user.username = username;
      user.email = branchEmail(username);
    }
  }
  if (user) {
    user.name = branch.name;
    await user.save();
  }
  await branch.save();
  await audit(
    req.user,
    active === undefined ? 'UPDATE' : active ? 'ACTIVATE' : 'DEACTIVATE',
    'BRANCH',
    branch._id,
    branch.name,
  );
  res.json(branch);
});

// Main branch sets a new password for a sub-branch (also clears any login lock).
r.post('/:id/password', async (req, res) => {
  const password = String(req.body.password || '');
  if (password.length < 8) return bad(res, 'Password must be at least 8 characters');
  const branch = await Branch.findById(req.params.id);
  if (!branch) return bad(res, 'Branch not found', 404);
  await User.findByIdAndUpdate(branch.user, {
    password: await bcrypt.hash(password, 12),
    failedAttempts: 0,
    lockedUntil: null,
  });
  await audit(req.user, 'RESET_PASSWORD', 'BRANCH', branch._id, branch.name);
  res.json({ message: 'Password updated' });
});

// Read-only look at one sub-branch's stock and today's sales.
r.get('/:id/overview', async (req, res) => {
  const branch = await Branch.findById(req.params.id).populate('user', 'username');
  if (!branch) return bad(res, 'Branch not found', 404);
  const medicines = await Medicine.find({ active: true, branch: branch._id })
    .populate('supplier', 'name')
    .sort({ name: 1 });
  const get = await stats([branch._id]);
  res.json({
    branch: {
      _id: branch._id,
      name: branch.name,
      address: branch.address,
      contactNumber: branch.contactNumber,
      active: branch.active,
      username: branch.user?.username || '',
    },
    stats: get(branch._id),
    medicines,
  });
});
export default r;
