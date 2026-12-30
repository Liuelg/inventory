import { Router } from "express"
import { DEMO_MODE } from "../demo/config.js"
import ConcessionReport from "../models/ConcessionReport.js"
import { DATE } from "../models/Employee.js"
import ExpenseReceipt from "../models/ExpenseReceipt.js"
import FinanceEntry from "../models/FinanceEntry.js"
import { requireRole } from "../middleware/auth.js"
import { uploadDocument } from "../middleware/upload.js"
import { documentName, documentType, sendDocument } from "../services/documents.js"
import { financeSummary } from "../services/finance.js"
import { found, handle, HttpError, pick } from "./helpers.js"

const router = Router()
router.use(requireRole("admin", "finance"))

const FIELDS = ["kind", "date", "category", "description", "amount", "paymentMethod", "party", "reference"]
const CONCESSION_TERMS = ["businessName", "machineNumber", "mag", "concessionRate", "discountRate", "vatRate"]
const CONCESSION_FIELDS = [...CONCESSION_TERMS, "salesUsd", "salesWithVat", "salesBeforeVat"]
const RECEIPT_TYPES = ["application/pdf", "image/jpeg", "image/png"]

function dateRange({ from, to }) {
  if (!DATE.test(from) || !DATE.test(to) || Number.isNaN(Date.parse(from)) || Number.isNaN(Date.parse(to))) {
    throw new HttpError(400, "Choose the dates")
  }
  if (from > to) throw new HttpError(400, "The start date is after the end date")
  if (Date.parse(to) - Date.parse(from) > 5 * 366 * 24 * 60 * 60 * 1000) {
    throw new HttpError(400, "Choose five years or less")
  }
  return { from, to }
}

router.get("/summary", handle(async (req, res) => {
  const tzOffset = Number(req.query.tzOffset) || 0
  res.json(await financeSummary({ ...dateRange(req.query), tzOffset }))
}))

router.get("/entries", handle(async (req, res) => {
  const { from, to } = dateRange(req.query)
  res.json(await FinanceEntry.find({ date: { $gte: from, $lte: to } }).sort({ date: -1, _id: -1 }).lean())
}))

/** Saves an entry together with the receipt sent along, if there is one. */
async function saveEntry(entry, file) {
  if (file && DEMO_MODE) throw new HttpError(403, "Files can't be uploaded in the demo")
  // Expenses from before receipts were asked for can still be corrected
  const isNewExpense = entry.kind === "expense" && (entry.isNew || entry.isModified("kind"))
  if (isNewExpense && !file && !entry.receipt && !DEMO_MODE) throw new HttpError(400, "Attach the receipt of this expense")
  if (!file) return entry.save()

  const name = documentName(file.originalname)
  const type = documentType(name, file.buffer)
  if (!RECEIPT_TYPES.includes(type)) throw new HttpError(400, "The receipt must be a PDF, or a JPG or PNG picture")
  await entry.validate()
  const replaced = entry.receipt?.file
  const { _id } = await ExpenseReceipt.create({ data: file.buffer })
  entry.receipt = { file: _id, name, type }
  try {
    await entry.save()
  } catch (err) {
    await ExpenseReceipt.deleteOne({ _id })
    throw err
  }
  if (replaced) await ExpenseReceipt.deleteOne({ _id: replaced })
  return entry
}

router.post("/entries", uploadDocument, handle(async (req, res) => {
  const entry = new FinanceEntry({ ...pick(req.body, FIELDS), createdBy: req.user.name })
  res.status(201).json(await saveEntry(entry, req.file))
}))

router.patch("/entries/:id", uploadDocument, handle(async (req, res) => {
  const entry = found(await FinanceEntry.findById(req.params.id), "Entry")
  entry.set(pick(req.body, FIELDS))
  res.json(await saveEntry(entry, req.file))
}))

router.get("/entries/:id/receipt", handle(async (req, res) => {
  const { receipt } = found(await FinanceEntry.findById(req.params.id).lean(), "Entry")
  const file = found(receipt && await ExpenseReceipt.findById(receipt.file), "Receipt")
  sendDocument(res, { ...receipt, data: file.data })
}))

router.delete("/entries/:id", handle(async (req, res) => {
  const { receipt } = found(await FinanceEntry.findByIdAndDelete(req.params.id), "Entry")
  if (receipt) await ExpenseReceipt.deleteOne({ _id: receipt.file })
  res.json({ message: "Entry deleted" })
}))

/** A month not saved yet starts with the terms of the last one before it. */
router.get("/concessions/:month", handle(async (req, res) => {
  const { month } = req.params
  const saved = await ConcessionReport.findOne({ month }).lean()
  if (saved) return res.json({ ...pick(saved, CONCESSION_FIELDS), month, saved: true })
  const last = await ConcessionReport.findOne({ month: { $lt: month } }).sort({ month: -1 }).lean()
  const start = new ConcessionReport(pick(last, CONCESSION_TERMS)).toObject()
  res.json({ ...pick(start, CONCESSION_TERMS), month, saved: false })
}))

router.put("/concessions/:month", handle(async (req, res) => {
  const { month } = req.params
  const report = await ConcessionReport.findOne({ month }) ?? new ConcessionReport({ month })
  report.set({ ...pick(req.body, CONCESSION_FIELDS), savedBy: req.user.name })
  await report.save()
  res.json({ ...pick(report, CONCESSION_FIELDS), month, saved: true })
}))

export default router
