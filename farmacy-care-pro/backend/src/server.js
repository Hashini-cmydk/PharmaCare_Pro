import 'dotenv/config';
import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { connectDB } from './config/db.js';
import auth from './routes/auth.js';
import medicines from './routes/medicines.js';
import suppliers from './routes/suppliers.js';
import sales from './routes/sales.js';
import reports from './routes/reports.js';
import branches from './routes/branches.js';
import { notFound, errorHandler } from './middleware/error.js';
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL?.split(',') || '*' }));
app.use(express.json());
app.use(morgan('dev'));
app.get('/api/health', (req, res) => res.json({ ok: true, service: 'PharmaCare Pro API' }));
app.use('/api/auth', auth);
app.use('/api/medicines', medicines);
app.use('/api/suppliers', suppliers);
app.use('/api/sales', sales);
app.use('/api/reports', reports);
app.use('/api/branches', branches);
app.use(notFound);
app.use(errorHandler);
const port = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(port, () => console.log(`API running on ${port}`)))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
