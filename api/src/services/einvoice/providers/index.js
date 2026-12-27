import process from "node:process"
import mock from "./mock.js"
import mor from "./mor.js"

/*
 * A provider is the only code that knows how a registration service looks on
 * the wire. It can talk to the Ministry directly or to an accredited supplier.
 *
 *   name        string
 *   isTest      true if what it returns is not a real registration
 *   assertReady()                 throw if configuration is missing
 *   register(document)            -> { irn, rrn, qr }
 *   find(document)                -> { irn, rrn, qr } | null
 *                                    match the seller too: companies can use
 *                                    the same invoice numbers. Asked before every retry, so a reply lost
 *                                    on the way back can't register a sale twice
 *   cancel({ irn, invoiceNumber, reason }) -> { reference }
 *   cancellationStatus({ irn, reference }) -> "pending" | "approved" | "refused"
 *
 * Throw InvoiceRejectedError when the service refuses the data. Any other
 * error counts as an outage and is retried.
 */

const PROVIDERS = { mock, mor }

/** The configured provider, or null when e-invoicing is off. */
export function getProvider() {
  const name = (process.env.EINVOICE_PROVIDER || "off").trim().toLowerCase()
  if (name === "off") return null
  const provider = PROVIDERS[name]
  if (!provider) throw new Error(`Unknown EINVOICE_PROVIDER "${name}". Use off, mock or mor.`)
  return provider
}
