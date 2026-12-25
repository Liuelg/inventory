// Turns a sale into a provider-neutral tax invoice. Pure functions: no
// database, no network, so the tax maths can be tested on its own.

export const TAXABLE = 1
export const NON_TAXABLE = 4

const CURRENCIES = ["eur", "usd", "birr", "visa", "gbp"]

/** The sale's data is wrong, so retrying without a fix is pointless. */
export class InvoiceDataError extends Error {}

const fromCents = (cents) => Math.round(cents) / 100

/** Line totals are entered per currency; the invoice is in ETB. Returns cents. */
export function lineToBirrCents(item, rates) {
  let birr = 0
  for (const currency of CURRENCIES) {
    const amount = item[currency] || 0
    if (!amount) continue
    if (currency === "birr") {
      birr += amount
      continue
    }
    const from = rates?.[currency]
    const to = rates?.birr
    // rates fall back to 1 when the exchange rate service is down. Using that
    // would register a $100 sale as 100 Birr.
    if (!(from > 0) || !(to > 1)) {
      throw new InvoiceDataError(
        `No exchange rate to Birr was available for ${currency.toUpperCase()} on this sale.`
      )
    }
    birr += (amount / from) * to
  }
  return Math.round(birr * 100)
}

/** Splits an amount in cents into net and VAT. */
export function splitVat(cents, vatRate, pricesIncludeVat) {
  if (pricesIncludeVat) {
    const net = Math.round((cents * 100) / (100 + vatRate))
    return { net, vat: cents - net }
  }
  return { net: cents, vat: Math.round((cents * vatRate) / 100) }
}

export function isValidTin(tin) {
  return /^\d{10}$/.test(tin || "")
}

/** What still has to be filled in before invoices can be issued. */
export function missingSellerFields(settings) {
  const missing = []
  if (!settings?.legalName) missing.push("legal name")
  if (!isValidTin(settings?.tin)) missing.push("10-digit TIN")
  if (!settings?.address) missing.push("address")
  return missing
}

/**
 * @param {object} sale - sale with items.item_id populated
 * @param {object} store
 * @param {object} settings - TaxSettings
 */
export function buildDocument(sale, store, settings) {
  const missing = missingSellerFields(settings)
  if (missing.length) {
    throw new InvoiceDataError(`Seller details are incomplete: ${missing.join(", ")}.`)
  }
  if (sale.customerTin && !isValidTin(sale.customerTin)) {
    throw new InvoiceDataError("The customer's TIN must be 10 digits.")
  }

  const totals = { net: 0, vat: 0, gross: 0 }
  const lines = sale.items.map((item, index) => {
    const product = item.item_id
    if (!product?.name) {
      throw new InvoiceDataError(`Item ${index + 1} no longer matches a product.`)
    }
    if (!(item.quantity > 0)) {
      throw new InvoiceDataError(`${product.name} has no quantity.`)
    }
    const taxable = product.taxType === TAXABLE
    const vatRate = taxable ? settings.vatRate : 0
    const cents = lineToBirrCents(item, sale.rates)
    const { net, vat } = splitVat(cents, vatRate, settings.pricesIncludeVat)
    totals.net += net
    totals.vat += vat
    totals.gross += net + vat
    return {
      lineNumber: index + 1,
      productId: String(product._id),
      code: product.code || String(product._id),
      description: product.name,
      quantity: item.quantity,
      unit: "PCS",
      taxType: taxable ? "VAT" : "NON_TAXABLE",
      vatRate,
      netAmount: fromCents(net),
      vatAmount: fromCents(vat),
      totalAmount: fromCents(net + vat),
    }
  })
  if (!lines.length) throw new InvoiceDataError("The sale has no items.")

  return {
    invoiceNumber: sale.invoiceNumber,
    issuedAt: new Date(sale.date_time).toISOString(),
    currency: "ETB",
    seller: {
      legalName: settings.legalName,
      tin: settings.tin,
      vatNumber: settings.vatNumber || "",
      address: settings.address,
      phone: settings.phone || "",
      branchCode: store.code,
      branchName: store.name,
    },
    buyer: {
      name: sale.customerName || "Walk-in customer",
      tin: sale.customerTin || "",
    },
    cashier: sale.salesName || "",
    lines,
    totals: {
      net: fromCents(totals.net),
      vat: fromCents(totals.vat),
      gross: fromCents(totals.gross),
    },
  }
}
