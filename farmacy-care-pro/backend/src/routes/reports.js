import { Router } from 'express';
import mongoose from 'mongoose';
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import AuditLog from '../models/AuditLog.js';
import { auth, roles, branchScope } from '../middleware/auth.js';
const r = Router();
r.get('/summary', auth, roles('OWNER', 'CASHIER'), async (req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const scope = branchScope(req);
  if (req.user.role === 'CASHIER') {
    const monthStart = new Date(start.getFullYear(), start.getMonth(), 1);
    const [stats] = await Sale.aggregate([
      {
        $match: {
          ...scope,
          cashier: new mongoose.Types.ObjectId(req.user.id),
          createdAt: { $gte: monthStart },
        },
      },
      {
        $group: {
          _id: null,
          todaySales: {
            $sum: { $cond: [{ $gte: ['$createdAt', start] }, '$total', 0] },
          },
          todayTransactions: {
            $sum: { $cond: [{ $gte: ['$createdAt', start] }, 1, 0] },
          },
          monthSales: { $sum: '$total' },
        },
      },
    ]);
    const todaySales = stats?.todaySales || 0;
    const todayTransactions = stats?.todayTransactions || 0;
    return res.json({
      todaySales,
      todayTransactions,
      todayAverageSale: todayTransactions ? todaySales / todayTransactions : 0,
      monthSales: stats?.monthSales || 0,
    });
  }

  const [sales, medicines, low, expiry] = await Promise.all([
    Sale.find({ createdAt: { $gte: start }, ...scope }),
    Medicine.countDocuments({ active: true, ...scope }),
    Medicine.countDocuments({
      active: true,
      ...scope,
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    }),
    Medicine.countDocuments({
      active: true,
      ...scope,
      expiryDate: { $lte: new Date(Date.now() + 30 * 864e5) },
    }),
  ]);
  res.json({
    todaySales: sales.reduce((a, s) => a + s.total, 0),
    todayTransactions: sales.length,
    medicines,
    low,
    expiry,
  });
});
r.get('/sales', auth, roles('OWNER', 'CASHIER'), async (req, res) => {
  const match = { ...branchScope(req) };
  if (req.user.role === 'CASHIER') match.cashier = new mongoose.Types.ObjectId(req.user.id);
  if (req.query.from || req.query.to) {
    match.createdAt = {};
    if (req.query.from) match.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) match.createdAt.$lte = new Date(req.query.to + 'T23:59:59.999Z');
  }
  const rows = await Sale.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$total' },
        transactions: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  res.json(rows);
});
r.get('/stock', auth, roles('OWNER'), async (req, res) =>
  res.json(
    await Medicine.find({ active: true, ...branchScope(req) })
      .populate('supplier', 'name')
      .sort({ quantity: 1 }),
  ),
);
r.get('/expiry', auth, roles('OWNER'), async (req, res) =>
  res.json(
    await Medicine.find({
      active: true,
      ...branchScope(req),
      expiryDate: { $lte: new Date(Date.now() + 90 * 864e5) },
    })
      .populate('supplier', 'name')
      .sort({ expiryDate: 1 }),
  ),
);
r.get('/audit', auth, roles('OWNER'), async (req, res) =>
  res.json(await AuditLog.find(branchScope(req)).populate('user', 'name role').sort({ createdAt: -1 }).limit(200)),
);
export default r;
