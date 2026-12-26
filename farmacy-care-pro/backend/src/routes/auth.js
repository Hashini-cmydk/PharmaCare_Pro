import { Router } from 'express';
import {
  createCashier,
  listUsers,
  login,
  me,
  registerCashier,
  resetCashierPassword,
} from '../controllers/auth.js';
import { auth, roles } from '../middleware/auth.js';
const r = Router();
r.post('/register', registerCashier);
r.post('/login', login);
r.get('/me', auth, me);
r.get('/users', auth, roles('OWNER'), listUsers);
r.post('/users', auth, roles('OWNER'), createCashier);
r.put('/users/:id/password', auth, roles('OWNER'), resetCashierPassword);
export default r;
