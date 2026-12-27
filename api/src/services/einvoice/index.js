import EInvoice from "../../models/EInvoice.js"
import Sale from "../../models/Sale.js"
import Store from "../../models/Stores.js"
import "../../models/Products.js"
import TaxSettings from "../../models/TaxSettings.js"
import { buildDocument, InvoiceDataError } from "./document.js"
import { InvoiceRejectedError } from "./errors.js"
import { forEachCompany } from "../companies.js"
import { getProvider } from "./providers/index.js"

const HOUR = 60 * 60 * 1000
export const REGISTRATION_DEADLINE_MS = 72 * HOUR
const WORKER_INTERVAL_MS = 30 * 1000
const STALE_LOCK_MS = 2 * 60 * 1000
const MAX_BACKOFF_MS = 15 * 60 * 1000
const PROVIDER_TIMEOUT_MS = 30 * 1000

const event = (type, message, user) => ({
  at: new Date(),
  type,
  message,
  user: user?.sub,
  userName: user?.name,
})

const backoff = (attempts) => Math.min(15000 * 2 ** Math.max(0, attempts - 1), MAX_BACKOFF_MS)

function withTimeout(promise) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("The registration service did not answer in time")),
      PROVIDER_TIMEOUT_MS
    )
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

export async function getTaxSettings() {
  return (await TaxSettings.findOne({ key: "default" })) ?? new TaxSettings()
}

/** Whether new sales in this store have to be registered. */
export async function isStoreEnabled(store) {
  if (!getProvider()) return false
  // PEDS stores register through their fiscal printer; doing both would
  // declare the same sale twice.
  if (store.pedsEnabled) return false
  const settings = await getTaxSettings()
  return settings.stores.some((id) => String(id) === String(store._id))
}

/** Builds the invoice content. Data problems are returned, not thrown. */
async function prepare(sale) {
  const [populated, store, settings] = await Promise.all([
    Sale.findById(sale._id).populate({ path: "items.item_id", model: "Products" }).lean(),
    Store.findById(sale.store).lean(),
    getTaxSettings(),
  ])
  try {
    if (!populated || !store) throw new InvoiceDataError("The sale or its store no longer exists.")
    return { document: buildDocument(populated, store, settings) }
  } catch (err) {
    if (err instanceof InvoiceDataError) return { error: err.message }
    throw err
  }
}

const stateFor = ({ document, error }) =>
  error
    ? { status: "rejected", document: null, lastError: error }
    : { status: "pending", document, lastError: null, nextAttemptAt: new Date(), attempts: 0 }

/** Creates the invoice for a sale. Safe to call again for the same sale. */
export async function enqueueSale(sale) {
  const provider = getProvider()
  if (!provider) return null

  let invoice = await EInvoice.findOne({ sale: sale._id })
  if (!invoice) {
    const prepared = await prepare(sale)
    const issuedAt = sale.createdAt ?? new Date()
    try {
      invoice = await EInvoice.create({
        sale: sale._id,
        store: sale.store,
        invoiceNumber: sale.invoiceNumber,
        provider: provider.name,
        isTest: provider.isTest,
        issuedAt,
        dueAt: new Date(issuedAt.getTime() + REGISTRATION_DEADLINE_MS),
        ...stateFor(prepared),
        events: [event("created", prepared.error)],
      })
    } catch (err) {
      if (err.code !== 11000) throw err
      invoice = await EInvoice.findOne({ sale: sale._id })
      if (!invoice) throw err
    }
  }
  await Sale.updateOne({ _id: sale._id }, { $unset: { needsEInvoice: 1 } })
  return invoice
}

/** Rebuilds a rejected invoice after its sale, product or settings were fixed. */
export async function rebuildInvoice(invoice, user) {
  const prepared = await prepare({ _id: invoice.sale, store: invoice.store })
  return EInvoice.findOneAndUpdate(
    { _id: invoice._id, status: "rejected" },
    { $set: stateFor(prepared), $push: { events: event("rebuilt", prepared.error, user) } },
    { new: true }
  )
}

/** Sends one invoice. Only one worker can hold an invoice at a time. */
export async function submitInvoice(id) {
  const provider = getProvider()
  if (!provider) return null

  const invoice = await EInvoice.findOneAndUpdate(
    { _id: id, status: "pending", provider: provider.name },
    { $set: { status: "submitting", lockedAt: new Date() }, $inc: { attempts: 1 } },
    { new: true }
  )
  if (!invoice) return null
  const held = { _id: id, status: "submitting", lockedAt: invoice.lockedAt }

  try {
    const result = await withTimeout(
      (async () => {
        // An earlier attempt may have gone through with its reply lost.
        const earlier = invoice.attempts > 1 ? await provider.find(invoice.document) : null
        return earlier ?? (await provider.register(invoice.document))
      })()
    )
    if (!result?.irn || !result?.qr) {
      throw new Error("The registration service answered without a registration number")
    }
    return await EInvoice.findOneAndUpdate(
      held,
      {
        $set: {
          status: "registered",
          irn: result.irn,
          rrn: result.rrn,
          qr: result.qr,
          registeredAt: new Date(),
          lastError: null,
        },
        $push: { events: event("registered", result.irn) },
      },
      { new: true }
    )
  } catch (err) {
    const rejected = err instanceof InvoiceRejectedError
    return EInvoice.findOneAndUpdate(
      held,
      {
        $set: {
          status: rejected ? "rejected" : "pending",
          lastError: err.message,
          nextAttemptAt: new Date(Date.now() + backoff(invoice.attempts)),
        },
        $push: {
          // Long outages would otherwise grow the log without limit
          events: {
            $each: [event(rejected ? "rejected" : "attempt_failed", err.message)],
            $slice: -100,
          },
        },
      },
      { new: true }
    )
  }
}

export async function requestCancellation(invoice, reason, user) {
  const provider = getProvider()
  if (!provider || provider.name !== invoice.provider) {
    throw new Error("The service that registered this invoice is not configured.")
  }
  const { reference } = await withTimeout(
    provider.cancel({ irn: invoice.irn, invoiceNumber: invoice.invoiceNumber, reason })
  )
  return EInvoice.findOneAndUpdate(
    { _id: invoice._id, status: "registered" },
    {
      $set: {
        status: "cancel_requested",
        cancelReason: reason,
        cancelReference: reference,
        nextAttemptAt: new Date(),
      },
      $push: { events: event("cancel_requested", reason, user) },
    },
    { new: true }
  )
}

async function checkCancellation(invoice, provider) {
  let status = "pending"
  let lastError = null
  try {
    status = await withTimeout(
      provider.cancellationStatus({ irn: invoice.irn, reference: invoice.cancelReference })
    )
  } catch (err) {
    lastError = err.message
  }
  const still = { _id: invoice._id, status: "cancel_requested" }
  if (status === "pending") {
    await EInvoice.updateOne(still, {
      $set: { lastError, nextAttemptAt: new Date(Date.now() + MAX_BACKOFF_MS) },
    })
    return
  }
  const approved = status === "approved"
  await EInvoice.updateOne(still, {
    $set: {
      status: approved ? "cancelled" : "registered",
      lastError: approved ? null : "The cancellation was refused.",
    },
    $push: { events: event(approved ? "cancelled" : "cancel_refused") },
  })
}

/** One pass over everything that is waiting in the current company. */
export async function processQueue() {
  const provider = getProvider()
  if (!provider) return

  // A crash between saving the sale and creating its invoice
  for (const sale of await Sale.find({ needsEInvoice: true }).limit(50)) {
    await enqueueSale(sale)
  }

  // A crash in the middle of sending
  await EInvoice.updateMany(
    { status: "submitting", lockedAt: { $lt: new Date(Date.now() - STALE_LOCK_MS) } },
    { $set: { status: "pending" } }
  )

  const waiting = { provider: provider.name, nextAttemptAt: { $lte: new Date() } }
  const pending = await EInvoice.find({ ...waiting, status: "pending" })
    .sort({ dueAt: 1 })
    .limit(50)
    .select("_id")
  for (const { _id } of pending) await submitInvoice(_id)

  const cancelling = await EInvoice.find({ ...waiting, status: "cancel_requested" }).limit(50)
  for (const invoice of cancelling) await checkCancellation(invoice, provider)
}

export function startEInvoiceWorker() {
  if (!getProvider()) return
  let running = false
  setInterval(async () => {
    if (running) return
    running = true
    try {
      // Suspended companies too: their sales still have a legal deadline
      await forEachCompany(processQueue)
    } catch (err) {
      console.error("[einvoice] Queue error:", err.message)
    } finally {
      running = false
    }
  }, WORKER_INTERVAL_MS)
  console.log(`[einvoice] On, provider "${getProvider().name}"`)
}

/** Why a sale can't be changed or deleted, or null if it can. */
export async function saleLock(sale, action) {
  const invoice = await EInvoice.findOne({ sale: sale._id }).select("status isTest")
  if (!invoice) {
    return sale.needsEInvoice && getProvider() ? "This sale is being registered for tax." : null
  }
  // Simulator leftovers must not lock sales once the simulator is off
  if (invoice.isTest && !getProvider()?.isTest) return null
  if (invoice.status === "rejected") return null
  if (invoice.status === "cancelled") {
    return action === "delete" ? null : "This sale's tax invoice was cancelled. Record a new sale instead."
  }
  if (invoice.status === "registered") {
    return "This sale has a registered tax invoice. Cancel the invoice first."
  }
  if (invoice.status === "cancel_requested") {
    return "The cancellation of this sale's tax invoice is not approved yet."
  }
  return "This sale is waiting for tax registration and can't be changed."
}

/** Adds a short invoice summary to plain sale objects. */
export async function attachInvoices(sales) {
  const invoices = await EInvoice.find({ sale: { $in: sales.map((s) => s._id) } })
    .select("sale status isTest dueAt lastError")
    .lean()
  const bySale = new Map(invoices.map((i) => [String(i.sale), i]))
  return sales.map((sale) => ({
    ...(sale.toObject?.() ?? sale),
    einvoice: bySale.get(String(sale._id)),
  }))
}
