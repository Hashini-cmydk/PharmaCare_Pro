import { Router } from 'express';
import Medicine from '../models/Medicine.js';
import Branch from '../models/Branch.js';
import StockMovement from '../models/StockMovement.js';
import { auth, roles, branchScope, ownerBranchScope } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';
import { MAIN_BRANCH } from '../config/mainBranch.js';
const r = Router();
const MANAGE = ['OWNER'];
const CREATE = ['OWNER', 'BRANCH'];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
r.use(auth, ownerBranchScope);

r.get('/', roles('OWNER', 'CASHIER', 'BRANCH'), async (req, res) => {
  const q = req.query.q?.trim();
  const filter = { active: true, ...branchScope(req) };
  if (q)
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { category: { $regex: q, $options: 'i' } },
      { batchNumber: { $regex: q, $options: 'i' } },
    ];
  res.json(await Medicine.find(filter).populate('supplier', 'name').sort({ name: 1 }));
});

// Search a medicine and see which pharmacies (main + sub-branches) currently have it in stock.
r.get('/availability', roles('OWNER', 'BRANCH'), async (req, res) => {
  const q = req.query.q?.trim();
  if (!q) return res.json([]);
  const rx = { $regex: escapeRegex(q), $options: 'i' };
  const branches = await Branch.find({ active: true });
  const branchMap = new Map(branches.map((b) => [String(b._id), b]));
  const meds = await Medicine.find({
    active: true,
    quantity: { $gt: 0 },
    expiryDate: { $gt: new Date() },
    $or: [{ name: rx }, { category: rx }, { batchNumber: rx }],
  }).lean();
  const myBranch = req.user.role === 'BRANCH' ? String(req.user.branch) : 'main';
  const groups = new Map();
  for (const m of meds) {
    const pharmacyId = m.branch ? String(m.branch) : 'main';
    const info = pharmacyId === 'main' ? MAIN_BRANCH : branchMap.get(pharmacyId);
    if (!info) continue; // belongs to a deactivated / deleted branch
    const key = m.name.trim().toLowerCase();
    const batch = {
      batchNumber: m.batchNumber,
      quantity: m.quantity,
      expiryDate: m.expiryDate,
    };
    if (!groups.has(key)) groups.set(key, { name: m.name, category: m.category, byPharmacy: new Map() });
    const g = groups.get(key);
    const p = g.byPharmacy.get(pharmacyId);
    if (!p) {
      g.byPharmacy.set(pharmacyId, {
        pharmacyId,
        pharmacyName: info.name,
        address: info.address || '',
        contactNumber: info.contactNumber || '',
        isMain: pharmacyId === 'main',
        isYou: pharmacyId === myBranch,
        quantity: m.quantity,
        unitPrice: m.unitPrice,
        expiryDate: m.expiryDate,
        batches: 1,
        batchDetails: [batch],
        low: false,
      });
    } else {
      // several batches of the same medicine in one pharmacy: add up stock, show the price of
      // the batch that expires first
      p.quantity += m.quantity;
      p.batches += 1;
      p.batchDetails.push(batch);
      if (m.expiryDate < p.expiryDate) {
        p.expiryDate = m.expiryDate;
        p.unitPrice = m.unitPrice;
      }
    }
    g.byPharmacy.get(pharmacyId).low =
      g.byPharmacy.get(pharmacyId).low || m.quantity <= m.reorderLevel;
  }
  const out = [...groups.values()]
    .map((g) => ({
      name: g.name,
      category: g.category,
      pharmacies: [...g.byPharmacy.values()].sort(
        (a, b) => Number(b.isYou) - Number(a.isYou) || b.quantity - a.quantity,
      ),
    }))
    .sort((a, b) => b.pharmacies.length - a.pharmacies.length || a.name.localeCompare(b.name));
  res.json(out);
});

r.get('/alerts', roles('OWNER', 'BRANCH'), async (req, res) => {
  const soon = new Date(Date.now() + 30 * 864e5);
  const scope = branchScope(req);
  const [low, expiry] = await Promise.all([
    Medicine.find({
      active: true,
      ...scope,
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    }).populate('supplier', 'name'),
    Medicine.find({ active: true, ...scope, expiryDate: { $lte: soon } }).populate(
      'supplier',
      'name',
    ),
  ]);
  res.json({ low, expiry });
});
r.post('/', roles(...CREATE), async (req, res) => {
  const m = await Medicine.create({ ...req.body, branch: branchScope(req).branch });
  await audit(req.user, 'CREATE', 'MEDICINE', m._id, m.name, branchScope(req).branch);
  res.status(201).json(m);
});
r.put('/:id', roles(...MANAGE), async (req, res) => {
  const { branch, ...body } = req.body; // a medicine can never be moved to another branch
  const m = await Medicine.findOneAndUpdate({ _id: req.params.id, ...branchScope(req) }, body, {
    new: true,
    runValidators: true,
  });
  if (!m) return res.status(404).json({ message: 'Medicine not found' });
  await audit(req.user, 'UPDATE', 'MEDICINE', m._id, m.name, branchScope(req).branch);
  res.json(m);
});
r.delete('/:id', roles(...MANAGE), async (req, res) => {
  const m = await Medicine.findOneAndUpdate(
    { _id: req.params.id, ...branchScope(req) },
    { active: false },
    { new: true },
  );
  if (!m) return res.status(404).json({ message: 'Medicine not found' });
  await audit(req.user, 'DEACTIVATE', 'MEDICINE', m._id, m.name, branchScope(req).branch);
  res.json({ message: 'Medicine deactivated' });
});
r.post('/:id/stock', roles(...MANAGE), async (req, res) => {
  const qty = Number(req.body.quantity);
  if (!qty || qty <= 0) return res.status(400).json({ message: 'Quantity must be positive' });
  const m = await Medicine.findOneAndUpdate(
    { _id: req.params.id, ...branchScope(req) },
    { $inc: { quantity: qty } },
    { new: true },
  );
  if (!m) return res.status(404).json({ message: 'Medicine not found' });
  await StockMovement.create({
    medicine: m._id,
    type: 'IN',
    quantity: qty,
    reference: 'Manual stock addition',
    user: req.user.id,
  });
  res.json(m);
});
export default r;
