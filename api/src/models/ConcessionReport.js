import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"

const percent = (value) => ({ type: Number, required: true, min: 0, max: 100, default: value })
const amount = { type: Number, required: true, min: 0 }

/**
 * What was typed in for one month's concession and MAG document. The terms are
 * kept with each month, so a new MAG doesn't alter the months before it. The
 * amounts are worked out in app/src/features/finance/concession.ts.
 */
const concessionReportSchema = new Schema({
  // The month of the sales, YYYY-MM
  month: { type: String, required: true, unique: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
  businessName: { type: String, required: true, trim: true, maxlength: 100 },
  machineNumber: { type: String, required: true, trim: true, maxlength: 40 },
  salesUsd: amount,
  salesWithVat: amount,
  salesBeforeVat: amount,
  mag: { ...amount, default: 382256.87 },
  concessionRate: percent(40),
  discountRate: percent(5),
  vatRate: percent(15),
  savedBy: { type: String },
}, { timestamps: true })

export default companyModel("ConcessionReport", concessionReportSchema)
