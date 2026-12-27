import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"

export const EINVOICE_STATUSES = [
  "pending", // waiting to be sent, or waiting for a retry
  "submitting", // claimed by a worker right now
  "registered", // has a registration number and QR code
  "rejected", // refused because of its data; someone has to fix it
  "cancel_requested", // waiting for the Ministry's approval
  "cancelled",
]

const eventSchema = new Schema(
  {
    at: { type: Date, default: Date.now },
    type: { type: String, required: true },
    message: String,
    user: { type: Schema.Types.ObjectId, ref: "User" },
    userName: String,
  },
  { _id: false }
)

// Kept in its own collection so the tax record outlives the sale it came from.
const eInvoiceSchema = new Schema(
  {
    sale: { type: Schema.Types.ObjectId, ref: "Sale", required: true, unique: true },
    store: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    invoiceNumber: { type: String, required: true, unique: true },
    status: { type: String, enum: EINVOICE_STATUSES, default: "pending" },
    provider: { type: String, required: true },
    // True when issued by the simulator: never a valid fiscal document
    isTest: { type: Boolean, default: false },

    // Snapshot of what is sent, in ETB. Null while it could not be built.
    document: { type: Schema.Types.Mixed, default: null },

    irn: String,
    rrn: String,
    qr: String,
    registeredAt: Date,

    // Offline sales must be registered within 72 hours
    issuedAt: { type: Date, required: true },
    dueAt: { type: Date, required: true },

    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now },
    lockedAt: Date,
    lastError: String,
    cancelReason: String,
    cancelReference: String,
    events: [eventSchema],
  },
  { timestamps: true }
)

eInvoiceSchema.index({ status: 1, nextAttemptAt: 1 })
eInvoiceSchema.index({ store: 1, issuedAt: -1 })

export default companyModel("EInvoice", eInvoiceSchema)
