import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"

const invoiceCounterSchema = new Schema({
  store: {
    type: Schema.Types.ObjectId,
    ref: "Store",
    required: true,
    unique: true,
  },
  sequence: {
    type: Number,
    default: 0,
    min: 0,
  },
})

export default companyModel("InvoiceCounter", invoiceCounterSchema)
