import mongoose from 'mongoose';
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['OWNER', 'CASHIER', 'BRANCH'], default: 'CASHIER' },
    username: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
    failedAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, null: true },
  },
  { timestamps: true },
);
userSchema.index(
  { role: 1 },
  { unique: true, partialFilterExpression: { role: 'OWNER' }, name: 'single_owner_account' },
);
export default mongoose.model('User', userSchema);
