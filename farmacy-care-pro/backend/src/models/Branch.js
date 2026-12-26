import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const generateBranchCode = () => `BR-${randomUUID().replaceAll('-', '').toUpperCase()}`;

const schema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      trim: true,
      default: generateBranchCode,
    },
    name: { type: String, required: true, trim: true },
    address: { type: String, trim: true },
    contactNumber: { type: String, trim: true },
    active: { type: Boolean, default: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

schema.pre('validate', function () {
  if (!this.code) this.code = generateBranchCode();
});

export default mongoose.model('Branch', schema);
