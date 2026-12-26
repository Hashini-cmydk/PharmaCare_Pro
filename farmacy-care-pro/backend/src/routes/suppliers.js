import { Router } from 'express';
import Supplier from '../models/Supplier.js';
import { auth, roles, branchScope, ownerBranchScope } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';
const r = Router();
const MANAGE = ['OWNER'];
const DEFAULT_SUPPLIERS = ['HealthLine Distributors', 'Ceylon Pharma Suppliers'];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
r.use(auth, ownerBranchScope);
r.get('/', roles('OWNER', 'BRANCH'), async (req, res) => {
  const scope = branchScope(req);
  const suppliers = scope.branch
    ? [...DEFAULT_SUPPLIERS, 'Lanka Pharmaceutical']
    : DEFAULT_SUPPLIERS;
  await Promise.all(
    suppliers.map((name) =>
      Supplier.findOneAndUpdate(
        { name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' }, ...scope },
        {
          $set: { active: true },
          $setOnInsert: { name, branch: scope.branch },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      ),
    ),
  );
  res.json(await Supplier.find({ active: true, ...scope }).sort({ name: 1 }));
});
r.post('/', roles(...MANAGE), async (req, res) => {
  const s = await Supplier.create({ ...req.body, branch: branchScope(req).branch });
  await audit(req.user, 'CREATE', 'SUPPLIER', s._id, s.name);
  res.status(201).json(s);
});
r.put('/:id', roles(...MANAGE), async (req, res) => {
  const { branch, ...body } = req.body;
  const s = await Supplier.findOneAndUpdate({ _id: req.params.id, ...branchScope(req) }, body, {
    new: true,
    runValidators: true,
  });
  if (!s) return res.status(404).json({ message: 'Supplier not found' });
  res.json(s);
});
r.delete('/:id', roles(...MANAGE), async (req, res) => {
  await Supplier.findOneAndUpdate({ _id: req.params.id, ...branchScope(req) }, { active: false });
  res.json({ message: 'Supplier deactivated' });
});
export default r;
