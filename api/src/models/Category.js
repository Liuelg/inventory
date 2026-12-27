import { Schema } from 'mongoose';
import { companyModel } from '../tenancy/model.js';

const categorySchema = new Schema(
  {
    name: { type: String, required: true },
  },
  { timestamps: true }
);

export default companyModel('Category', categorySchema);
