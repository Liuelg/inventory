import { Router } from "express"
import mongoose from "mongoose"
import EInvoice, { EINVOICE_STATUSES } from "../models/EInvoice.js"
import Products from "../models/Products.js"
import Store from "../models/Stores.js"
import {
  getTaxSettings,
  isStoreEnabled,
  rebuildInvoice,
  requestCancellation,
  submitInvoice,
} from "../services/einvoice/index.js"
import { missingSellerFields, NON_TAXABLE, TAXABLE } from "../services/einvoice/document.js"
import { getProvider } from "../services/einvoice/providers/index.js"

const router = Router()
const SETTINGS_FIELDS = [
  "legalName", "tin", "vatNumber", "address", "phone", "vatRate", "pricesIncludeVat", "stores",
]

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res)
  } catch (err) {
    const invalid = err.name === "ValidationError" || err.name === "CastError"
    res.status(invalid ? 400 : 500).json({ message: err.message })
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Admins only" })
  next()
}

/** Admins see every store; everyone else only their own. */
function scope(req) {
  if (req.user?.role === "admin") return {}
  return { store: req.user?.store ?? null }
}

async function findInvoice(req, res) {
  const { id } = req.params
  const invoice = mongoose.isValidObjectId(id)
    ? await EInvoice.findOne({ _id: id, ...scope(req) })
    : null
  if (!invoice) res.status(404).json({ message: "Tax invoice not found" })
  return invoice
}

router.get("/status", handle(async (req, res) => {
  const provider = getProvider()
  const store = req.user?.store ? await Store.findById(req.user.store).lean() : null
  const settings = provider ? await getTaxSettings() : null
  res.json({
    enabled: Boolean(provider),
    isTest: provider?.isTest ?? false,
    provider: provider?.name ?? "off",
    myStoreEnabled: store ? await isStoreEnabled(store) : false,
    stores: settings?.stores ?? [],
  })
}))

async function settingsResponse(settings) {
  return {
    ...Object.fromEntries(SETTINGS_FIELDS.map((f) => [f, settings[f]])),
    missing: missingSellerFields(settings),
    products: {
      taxable: await Products.countDocuments({ taxType: TAXABLE }),
      nonTaxable: await Products.countDocuments({ taxType: { $ne: TAXABLE } }),
    },
  }
}

router.get("/settings", adminOnly, handle(async (_req, res) => {
  res.json(await settingsResponse(await getTaxSettings()))
}))

router.put("/settings", adminOnly, handle(async (req, res) => {
  const settings = await getTaxSettings()
  for (const field of SETTINGS_FIELDS) {
    if (req.body[field] !== undefined) settings[field] = req.body[field]
  }
  const missing = missingSellerFields(settings)
  if (settings.stores.length && missing.length) {
    return res.status(400).json({ message: `Before turning on a store, fill in: ${missing.join(", ")}.` })
  }
  const pedsStore = await Store.findOne({ _id: { $in: settings.stores }, pedsEnabled: true })
  if (pedsStore) {
    return res.status(400).json({
      message: `${pedsStore.name} already registers sales through PEDS. Turn PEDS off there first.`,
    })
  }
  await settings.save()
  res.json(await settingsResponse(settings))
}))

// Every product starts as non-taxable, so this sets them all in one go
router.put("/product-tax", adminOnly, handle(async (req, res) => {
  const taxType = req.body.taxable ? TAXABLE : NON_TAXABLE
  await Products.updateMany({}, { $set: { taxType } })
  res.json(await settingsResponse(await getTaxSettings()))
}))

router.get("/", handle(async (req, res) => {
  const query = scope(req)
  if (EINVOICE_STATUSES.includes(req.query.status)) query.status = req.query.status
  const invoices = await EInvoice.find(query)
    .select("-events -document.lines")
    .populate("store", "name code")
    .sort({ issuedAt: -1 })
    .limit(500)
  res.json(invoices)
}))

router.get("/by-sale/:id", handle(async (req, res) => {
  const { id } = req.params
  const invoice = mongoose.isValidObjectId(id)
    ? await EInvoice.findOne({ sale: id, ...scope(req) }).populate("store", "name code")
    : null
  if (!invoice) return res.status(404).json({ message: "Tax invoice not found" })
  res.json(invoice)
}))

router.post("/:id/retry", handle(async (req, res) => {
  let invoice = await findInvoice(req, res)
  if (!invoice) return
  if (invoice.status === "rejected") invoice = await rebuildInvoice(invoice, req.user)
  if (invoice?.status === "pending") await submitInvoice(invoice._id)
  res.json(await EInvoice.findById(req.params.id).populate("store", "name code"))
}))

router.post("/:id/cancel", adminOnly, handle(async (req, res) => {
  const invoice = await findInvoice(req, res)
  if (!invoice) return
  const reason = String(req.body.reason || "").trim()
  if (!reason) return res.status(400).json({ message: "Give a reason for the cancellation." })
  if (invoice.status !== "registered") {
    return res.status(409).json({ message: "Only a registered invoice can be cancelled." })
  }
  try {
    res.json(await requestCancellation(invoice, reason, req.user))
  } catch (err) {
    res.status(502).json({ message: `Could not request the cancellation: ${err.message}` })
  }
}))

export default router
