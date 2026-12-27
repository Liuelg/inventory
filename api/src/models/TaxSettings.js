import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"

// One document (key: "default") holding the seller details that go on every
// tax invoice. API credentials are NOT stored here: they live in env vars.
const taxSettingsSchema = new Schema(
  {
    key: { type: String, default: "default", unique: true },
    legalName: { type: String, default: "", trim: true },
    tin: { type: String, default: "", trim: true },
    vatNumber: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
    vatRate: { type: Number, default: 15, min: 0, max: 100 },
    pricesIncludeVat: { type: Boolean, default: true },
    // Stores whose sales are registered as electronic invoices
    stores: [{ type: Schema.Types.ObjectId, ref: "Store" }],
  },
  { timestamps: true }
)

export default companyModel("TaxSettings", taxSettingsSchema)
