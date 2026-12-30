import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"

const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, sparse: true },
  phone: { type: String, unique: true, sparse: true },
  password: { type: String, required: true }, 
  role: { 
    type: String, 
    enum: ['admin', 'sales', 'stock', 'hr', 'finance'], 
    default: 'stock' 
  },
  is_active: {type: Boolean},
  store: { type: Schema.Types.ObjectId, ref: 'Store' },
  // Whose account it is. Missing on the first admin and on accounts from before HR
  employee: { type: Schema.Types.ObjectId, ref: 'Employee', unique: true, sparse: true }
}, { timestamps: true });

userSchema.index({ role: 1, store: 1 })

export default companyModel('User', userSchema);
