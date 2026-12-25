import crypto from "node:crypto"
import process from "node:process"
import { InvoiceRejectedError } from "../errors.js"

/*
 * Simulates a registration service so the whole flow can be built and tested
 * without credentials. EINVOICE_MOCK_MODE: ok (default), offline, reject.
 */
const registered = new Map()
const mode = () => process.env.EINVOICE_MOCK_MODE || "ok"

function assertOnline() {
  if (mode() === "offline") throw new Error("Simulated outage: service unreachable")
}

export default {
  name: "mock",
  isTest: true,

  assertReady() {},

  async register(document) {
    assertOnline()
    if (mode() === "reject") throw new InvoiceRejectedError("Simulated rejection: invalid data")
    const irn = `TEST-${crypto.randomBytes(12).toString("hex").toUpperCase()}`
    const result = {
      irn,
      rrn: `TEST-R-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
      qr: `TEST INVOICE - NOT VALID|${irn}|${document.seller.tin}|${document.totals.gross}`,
    }
    registered.set(document.invoiceNumber, result)
    return result
  },

  async find(invoiceNumber) {
    assertOnline()
    return registered.get(invoiceNumber) ?? null
  },

  async cancel() {
    assertOnline()
    return { reference: `TEST-C-${crypto.randomBytes(4).toString("hex").toUpperCase()}` }
  },

  async cancellationStatus() {
    assertOnline()
    return "approved"
  },
}
