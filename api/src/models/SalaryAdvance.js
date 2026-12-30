import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"
import { DATE } from "./Employee.js"

/** Money given ahead of payday. Approved payrolls add to `repaid`. */
const salaryAdvanceSchema = new Schema({
  employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
  date: { type: String, required: true, match: DATE },
  amount: { type: Number, required: true, min: 0.01 },
  // The most to take back from one month's pay
  monthlyRepayment: { type: Number, required: true, min: 0.01 },
  repaid: { type: Number, default: 0, min: 0 },
  note: { type: String, trim: true },
  createdBy: { type: String },
}, { timestamps: true })

salaryAdvanceSchema.index({ employee: 1 })

export default companyModel("SalaryAdvance", salaryAdvanceSchema)
