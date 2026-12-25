import test from "node:test"
import assert from "node:assert/strict"
import {
  buildDocument,
  InvoiceDataError,
  lineToBirrCents,
  splitVat,
} from "../src/services/einvoice/document.js"

const rates = { eur: 0.92, usd: 1, birr: 145, visa: 1, gbp: 0.79 }
const settings = {
  legalName: "Test Leather PLC",
  tin: "0012345678",
  address: "Addis Ababa",
  vatRate: 15,
  pricesIncludeVat: true,
}
const store = { code: "DTN", name: "Downtown" }
const bag = { _id: "p1", name: "Bag", taxType: 1 }
const sale = (over = {}) => ({
  invoiceNumber: "DTN-001",
  date_time: new Date("2026-12-25T08:00:00Z"),
  rates,
  items: [{ item_id: bag, quantity: 2, birr: 1150 }],
  ...over,
})

test("VAT is taken out of inclusive prices", () => {
  const doc = buildDocument(sale(), store, settings)
  assert.deepEqual(doc.totals, { net: 1000, vat: 150, gross: 1150 })
})

test("VAT is added to exclusive prices", () => {
  const doc = buildDocument(sale(), store, { ...settings, pricesIncludeVat: false })
  assert.deepEqual(doc.totals, { net: 1150, vat: 172.5, gross: 1322.5 })
})

test("net and VAT always add up to the price paid", () => {
  for (let cents = 1; cents < 5000; cents += 7) {
    const { net, vat } = splitVat(cents, 15, true)
    assert.equal(net + vat, cents)
  }
})

test("non-taxable products carry no VAT", () => {
  const items = [{ item_id: { ...bag, taxType: 4 }, quantity: 1, birr: 500 }]
  const doc = buildDocument(sale({ items }), store, settings)
  assert.deepEqual(doc.totals, { net: 500, vat: 0, gross: 500 })
})

test("mixed currencies are converted to Birr", () => {
  assert.equal(lineToBirrCents({ usd: 10, birr: 50 }, rates), 150000)
  assert.equal(lineToBirrCents({ eur: 9.2 }, rates), 145000)
})

test("foreign currency without a real rate is refused, Birr is not", () => {
  const noRates = { eur: 1, usd: 1, birr: 1, visa: 1, gbp: 1 }
  assert.throws(() => lineToBirrCents({ usd: 100 }, noRates), InvoiceDataError)
  assert.equal(lineToBirrCents({ birr: 100 }, noRates), 10000)
})

test("missing seller details and bad customer TINs are refused", () => {
  assert.throws(() => buildDocument(sale(), store, { ...settings, tin: "" }), /10-digit TIN/)
  assert.throws(() => buildDocument(sale({ customerTin: "123" }), store, settings), /10 digits/)
})
