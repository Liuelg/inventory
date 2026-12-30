import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"
import { DATE } from "./Employee.js"

/** Money in or out that isn't a sale or a payroll. Birr. */
const financeEntrySchema = new Schema({
  kind: { type: String, enum: ["expense", "income"], required: true },
  date: { type: String, required: true, match: DATE },
  category: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  amount: { type: Number, required: true, min: 0.01 },
  paymentMethod: { type: String, enum: ["cash", "bank", "mobile", "other"], default: "cash" },
  party: { type: String, trim: true },
  reference: { type: String, trim: true },
  // Asked for on every new expense. The file itself is in ExpenseReceipt
  receipt: {
    type: new Schema({
      file: { type: Schema.Types.ObjectId, ref: "ExpenseReceipt", required: true },
      name: { type: String, required: true },
      type: { type: String, required: true },
    }, { _id: false }),
  },
  createdBy: { type: String },
}, { timestamps: true })

financeEntrySchema.index({ date: -1 })

export default companyModel("FinanceEntry", financeEntrySchema)
