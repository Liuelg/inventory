import { Schema } from 'mongoose';
import { companyModel } from '../tenancy/model.js';

const subCategorySchema = new Schema(
  {
    name: { type: String, required: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  },
  { timestamps: true }
);

export default companyModel('SubCategory', subCategorySchema);
