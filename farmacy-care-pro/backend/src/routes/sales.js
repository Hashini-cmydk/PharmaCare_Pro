import { Router } from 'express';
import mongoose from 'mongoose';
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import StockMovement from '../models/StockMovement.js';
import { auth, roles, branchScope } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';
const r = Router();
r.get('/', auth, roles('OWNER', 'CASHIER'), async (req, res) => {
  const filter = { ...branchScope(req) };
  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) filter.createdAt.$lte = new Date(req.query.to + 'T23:59:59.999Z');
  }
  if (req.user.role === 'CASHIER') filter.cashier = req.user.id;
  res.json(await Sale.find(filter).populate('cashier', 'name').sort({ createdAt: -1 }).limit(500));
});
r.post('/', auth, roles('OWNER', 'CASHIER'), async (req, res) => {
  const { items, paymentMethod = 'CASH', customerName = 'Walk-in Customer' } = req.body;
  if (!Array.isArray(items) || !items.length)
    return res.status(400).json({ message: 'Add at least one medicine' });
  const session = await mongoose.startSession();
  let sale;
  try {
    await session.withTransaction(async () => {
      let subtotal = 0;
      const final = [];
      for (const i of items) {
        const m = await Medicine.findOne({ _id: i.medicine, active: true, ...branchScope(req) }).session(session);
        const qty = Number(i.quantity);
        if (!m || qty < 1)
          throw Object.assign(new Error('Invalid medicine or quantity'), { status: 400 });
        if (m.quantity < qty)
          throw Object.assign(new Error(`Insufficient stock: ${m.name}`), { status: 400 });
        const total = m.unitPrice * qty;
        subtotal += total;
        final.push({ medicine: m._id, name: m.name, quantity: qty, unitPrice: m.unitPrice, total });
        m.quantity -= qty;
        await m.save({ session });
        await StockMovement.create(
          [
            {
              medicine: m._id,
              type: 'OUT',
              quantity: qty,
              reference: 'POS sale',
              user: req.user.id,
            },
          ],
          { session },
        );
      }
      const invoice = 'INV-' + Date.now();
      [sale] = await Sale.create(
        [
          {
            invoiceNumber: invoice,
            items: final,
            subtotal,
            total: subtotal,
            paymentMethod,
            customerName,
            cashier: req.user.id,
            branch: branchScope(req).branch,
          },
        ],
        { session },
      );
    });
  } finally {
    session.endSession();
  }
  await audit(req.user, 'CREATE', 'SALE', sale._id, sale.invoiceNumber);
  res.status(201).json(await sale.populate('cashier', 'name'));
});
r.get('/:id', auth, roles('OWNER', 'CASHIER'), async (req, res) => {
  const filter = { _id: req.params.id, ...branchScope(req) };
  if (req.user.role === 'CASHIER') filter.cashier = req.user.id;
  const s = await Sale.findOne(filter).populate('cashier', 'name');
  if (!s) return res.status(404).json({ message: 'Sale not found' });
  res.json(s);
});
export default r;
