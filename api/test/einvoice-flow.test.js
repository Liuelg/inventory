/*
 * Runs the real routes against a real MongoDB. Skipped unless TEST_MONGO_URI is
 * set. It ERASES that database, so the name has to end in "_test":
 *   TEST_MONGO_URI=mongodb://127.0.0.1:27017/inventory_test npm test
 */
import test, { before } from "node:test"
import assert from "node:assert/strict"
import process from "node:process"
import { MAIN_COMPANY, runInCompany } from "../src/tenancy/context.js"

const uri = process.env.TEST_MONGO_URI
const options = { skip: uri ? false : "TEST_MONGO_URI is not set" }

process.env.TELEGRAM_BOT_TOKEN = ""
process.env.EINVOICE_PROVIDER = "mock"

let base, models, einvoice, store, product
const users = {
  admin: { role: "admin", name: "Admin" },
  sales: { role: "sales", name: "Seller" },
  other: { role: "sales", name: "Other store" },
}

async function call(user, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", "x-user": user },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json() }
}

const sell = (over = {}) =>
  call("sales", "POST", "/sales", {
    items: [{ item_id: product.id, quantity: 1, birr: 1150, price: 10 }],
    totalAmount: 0,
    ...over,
  })

const shelf = async () => (await models.Store.findById(store._id)).items[0].quantity
const invoiceFor = (sale) => models.EInvoice.findOne({ sale: sale._id })

async function until(sale, status) {
  for (let i = 0; i < 100; i++) {
    const invoice = await invoiceFor(sale)
    if (invoice?.status === status) return invoice
    await new Promise((r) => setTimeout(r, 20))
  }
  assert.fail(`never became ${status}: ${(await invoiceFor(sale))?.status}`)
}

async function runQueueNow() {
  await models.EInvoice.updateMany({}, { $set: { nextAttemptAt: new Date(0) } })
  await einvoice.processQueue()
}

before(() => runInCompany(MAIN_COMPANY, async () => {
  if (!uri) return
  if (!/_test(\?|$)/.test(uri)) throw new Error('The TEST_MONGO_URI database must end in "_test"')
  const mongoose = (await import("mongoose")).default
  const express = (await import("express")).default
  await mongoose.connect(uri)
  await mongoose.connection.dropDatabase()

  const load = async (name) => (await import(`../src/models/${name}.js`)).default
  models = {
    Store: await load("Stores"),
    Products: await load("Products"),
    Sale: await load("Sale"),
    EInvoice: await load("EInvoice"),
    CurrencyRate: await load("CurrencyRate"),
  }
  einvoice = await import("../src/services/einvoice/index.js")
  await Promise.all([models.Sale.init(), models.EInvoice.init()])

  await models.CurrencyRate.create({
    base: "USD",
    date: new Date(),
    rates: { eur: 0.92, usd: 1, birr: 145, visa: 1, gbp: 0.79 },
  })
  product = await models.Products.create({ name: "Bag", taxType: 1 })
  store = await models.Store.create({
    name: "Downtown",
    code: "DTN",
    address: "Addis",
    items: [{ item_id: product._id, quantity: 100, price: 10 }],
  })
  users.sales.store = String(store._id)
  users.other.store = String(new mongoose.Types.ObjectId())

  const app = express()
  app.use(express.json())
  app.use((req, _res, next) => {
    req.user = users[req.headers["x-user"]]
    runInCompany(MAIN_COMPANY, () => next())
  })
  app.use("/sales", (await import("../src/routes/sales.js")).default)
  app.use("/einvoices", (await import("../src/routes/einvoices.js")).default)
  await new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      base = `http://127.0.0.1:${server.address().port}`
      resolve()
    })
  })
}))

test("e-invoicing", options, (t) => runInCompany(MAIN_COMPANY, async () => {
  await t.test("a store that is not turned on gets no invoice", async () => {
    const { status, body } = await sell()
    assert.equal(status, 201)
    assert.equal(body.einvoice, undefined)
    assert.equal(await invoiceFor(body), null)
  })

  await t.test("a store can't be turned on without seller details", async () => {
    const incomplete = await call("admin", "PUT", "/einvoices/settings", { stores: [store.id] })
    assert.equal(incomplete.status, 400)
    const denied = await call("sales", "PUT", "/einvoices/settings", { stores: [] })
    assert.equal(denied.status, 403)
    const ok = await call("admin", "PUT", "/einvoices/settings", {
      legalName: "Test PLC", tin: "0012345678", address: "Addis", stores: [store.id],
    })
    assert.equal(ok.status, 200)
  })

  await t.test("a sale is registered, then locked, then cancellable", async () => {
    const { body: sale } = await sell()
    const invoice = await until(sale, "registered")
    assert.match(invoice.irn, /^TEST-/)
    assert.deepEqual(invoice.document.totals, { net: 1000, vat: 150, gross: 1150 })
    const stock = await shelf()

    assert.equal((await call("admin", "PATCH", `/sales/${sale._id}`, { remarks: "x" })).status, 409)
    assert.equal((await call("admin", "DELETE", `/sales/${sale._id}`)).status, 409)
    assert.equal((await call("other", "GET", `/einvoices/by-sale/${sale._id}`)).status, 404)
    assert.equal((await call("sales", "POST", `/einvoices/${invoice._id}/cancel`, { reason: "x" })).status, 403)
    assert.equal((await call("admin", "POST", `/einvoices/${invoice._id}/cancel`, {})).status, 400)

    const cancel = await call("admin", "POST", `/einvoices/${invoice._id}/cancel`, { reason: "Wrong item" })
    assert.equal(cancel.body.status, "cancel_requested")
    assert.equal((await call("admin", "DELETE", `/sales/${sale._id}`)).status, 409)
    await runQueueNow()
    await until(sale, "cancelled")

    assert.equal((await call("admin", "DELETE", `/sales/${sale._id}`)).status, 200)
    assert.equal(await shelf(), stock + 1)
    assert.ok(await invoiceFor(sale), "the tax record outlives the sale")
  })

  await t.test("an outage never blocks the sale and is retried", async () => {
    process.env.EINVOICE_MOCK_MODE = "offline"
    const { status, body: sale } = await sell()
    assert.equal(status, 201)
    let invoice
    for (let i = 0; i < 100 && !invoice?.lastError; i++) {
      await new Promise((r) => setTimeout(r, 20))
      invoice = await invoiceFor(sale)
    }
    assert.equal(invoice.status, "pending")
    assert.equal(invoice.dueAt - invoice.issuedAt, 72 * 60 * 60 * 1000)
    process.env.EINVOICE_MOCK_MODE = "ok"
    await runQueueNow()
    await until(sale, "registered")
  })

  await t.test("a lost reply does not register the sale twice", async () => {
    const mock = (await import("../src/services/einvoice/providers/mock.js")).default
    const register = mock.register
    let calls = 0
    let first
    mock.register = async (document) => {
      calls++
      first = await register(document)
      throw new Error("Connection lost before the reply")
    }
    const { body: sale } = await sell()
    for (let i = 0; i < 100 && !(await invoiceFor(sale))?.lastError; i++) {
      await new Promise((r) => setTimeout(r, 20))
    }
    await runQueueNow()
    mock.register = register
    const invoice = await until(sale, "registered")
    assert.equal(calls, 1)
    assert.equal(invoice.irn, first.irn)
  })

  await t.test("a rejected sale can be fixed and is sent again", async () => {
    process.env.EINVOICE_MOCK_MODE = "reject"
    const { body: sale } = await sell()
    await until(sale, "rejected")
    process.env.EINVOICE_MOCK_MODE = "ok"
    const fixed = await call("admin", "PATCH", `/sales/${sale._id}`, {
      items: [{ item_id: product.id, quantity: 1, birr: 2300, price: 10 }],
    })
    assert.equal(fixed.status, 200)
    assert.equal((await until(sale, "registered")).document.totals.gross, 2300)
  })

  await t.test("resending the same sale records it once", async () => {
    const stock = await shelf()
    const clientRef = "phone-1"
    const [a, b] = await Promise.all([sell({ clientRef }), sell({ clientRef })])
    const again = await sell({ clientRef })
    assert.equal(again.status, 200)
    assert.ok([a, b].some((r) => r.status === 201))
    assert.equal(await models.Sale.countDocuments({ clientRef }), 1)
    assert.equal(await shelf(), stock - 1)
  })

  await t.test("simultaneous sales never oversell or lose stock", async () => {
    await models.Store.updateOne({ _id: store._id }, { $set: { "items.0.quantity": 5 } })
    const results = await Promise.all(Array.from({ length: 8 }, () => sell()))
    assert.equal(results.filter((r) => r.status === 201).length, 5)
    assert.equal(await shelf(), 0)
    await models.Store.updateOne({ _id: store._id }, { $set: { "items.0.quantity": 50 } })
  })

  await t.test("a crash before queueing is picked up by the worker", async () => {
    const { body: sale } = await sell()
    await until(sale, "registered")
    await models.EInvoice.deleteOne({ sale: sale._id })
    await models.Sale.updateOne({ _id: sale._id }, { $set: { needsEInvoice: true } })
    await runQueueNow()
    await until(sale, "registered")
  })

  await t.test("turning the simulator off unlocks its test sales", async () => {
    const { body: sale } = await sell()
    await until(sale, "registered")
    process.env.EINVOICE_PROVIDER = "off"
    assert.equal((await call("admin", "DELETE", `/sales/${sale._id}`)).status, 200)
    process.env.EINVOICE_PROVIDER = "mock"
  })
}))
