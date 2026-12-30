import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"

/** The file of an expense's receipt. Apart from the entry, so that lists stay light. */
const expenseReceiptSchema = new Schema({
  data: { type: Buffer, required: true },
}, { timestamps: true })

export default companyModel("ExpenseReceipt", expenseReceiptSchema)
