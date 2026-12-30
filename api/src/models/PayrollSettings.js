import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"
import { DEFAULT_SETTINGS } from "../services/payroll.js"

/** One per company. Until it is saved, DEFAULT_SETTINGS apply. */
const payrollSettingsSchema = new Schema({
  _id: { type: String, default: "settings" },
  // Monthly income tax. The last bracket has no upper limit (null)
  brackets: {
    type: [{ _id: false, upTo: { type: Number, default: null }, rate: { type: Number, required: true } }],
    default: DEFAULT_SETTINGS.brackets,
  },
  employeePension: { type: Number, default: DEFAULT_SETTINGS.employeePension },
  employerPension: { type: Number, default: DEFAULT_SETTINGS.employerPension },
  // One unpaid day takes off salary / workingDays
  workingDays: { type: Number, default: DEFAULT_SETTINGS.workingDays },
}, { timestamps: true })

export default companyModel("PayrollSettings", payrollSettingsSchema)
