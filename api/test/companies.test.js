/*
 * Runs the whole API with several companies. Same rules as einvoice-flow.test.js:
 * needs TEST_MONGO_URI, whose name must end in "_test". It uses (and ERASES) its
 * own databases, named after that one.
 */
import test, { after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import process from "node:process"

const uri = process.env.TEST_MONGO_URI
const options = { skip: uri ? false : "TEST_MONGO_URI is not set" }
const PASSWORD = "test-password-1"
const base = "http://127.0.0.1:38917"

let mongoose

async function call(token, method, path, body) {
  const form = body instanceof FormData
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      ...(form ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form ? body : body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json().catch(() => null) }
}

const login = (company, identifier = "boss@example.com") =>
  call(null, "POST", "/auth/login", { company, identifier, password: PASSWORD })

async function dropTestDatabases() {
  const main = mongoose.connection.name
  if (!main.endsWith("_companies_test")) throw new Error("Not the test database")
  const { databases } = await mongoose.connection.db.admin().listDatabases()
  for (const { name } of databases) {
    if (name === main || name.startsWith(`${main}_`)) {
      await mongoose.connection.useDb(name).dropDatabase()
    }
  }
}

after(async () => {
  if (!mongoose) return
  await dropTestDatabases()
  await mongoose.disconnect()
})

test("companies", options, async (t) => {
  if (!/_test(\?|$)/.test(uri)) throw new Error('The TEST_MONGO_URI database must end in "_test"')
  Object.assign(process.env, {
    MONGO_URI: uri.replace(/_test(?=\?|$)/, "_companies_test"),
    JWT_SECRET: "test-only",
    PORT: "38917",
    TELEGRAM_BOT_TOKEN: "",
    EINVOICE_PROVIDER: "off",
    DEMO_MODE: "",
  })

  // Uploaded photos go to a temporary folder, not the project
  process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "companies-test-")))

  mongoose = (await import("mongoose")).default
  const bcrypt = (await import("bcryptjs")).default
  await mongoose.connect(process.env.MONGO_URI)
  await dropTestDatabases()
  // What an installation from before there were companies looks like
  const hash = await bcrypt.hash(PASSWORD, 4)
  await mongoose.connection.db.collection("users").insertOne({
    name: "Old Admin", email: "boss@example.com", password: hash, role: "admin", is_active: true,
  })
  await mongoose.connection.db.collection("categories").insertOne({ name: "Existing bags" })
  await mongoose.connection.db.collection("platformowners").insertOne({ email: "owner@example.com", password: hash })
  await mongoose.disconnect()

  await import("../src/app.js")
  for (let i = 0; i < 100; i++) {
    const found = await call(null, "GET", "/none").catch(() => null)
    if (found && (await mongoose.connection.db?.collection("companies").countDocuments())) break
    await new Promise((r) => setTimeout(r, 50))
  }

  const photos = () => fs.readdirSync("uploads/sales").length
  let sina, acme, owner
  let acmeId

  await t.test("existing data becomes the first company", async () => {
    const company = await call(null, "POST", "/auth/company", { code: " sina " })
    assert.deepEqual(company.body, { company: { code: "SINA", name: "Sina Leather" } })
    const session = await login("sina")
    assert.equal(session.status, 200)
    assert.deepEqual(session.body.user.company, { code: "SINA", name: "Sina Leather" })
    sina = session.body.token
    const categories = await call(sina, "GET", "/categories")
    assert.match(JSON.stringify(categories.body), /Existing bags/)
  })

  await t.test("a company code is required and has to exist", async () => {
    assert.equal((await call(null, "POST", "/auth/company", { code: "NOPE" })).status, 404)
    assert.equal((await call(null, "POST", "/auth/company", { code: { $ne: null } })).status, 404)
    assert.equal((await login(undefined)).status, 400)
    assert.equal((await login("NOPE")).status, 404)
    assert.equal((await login({ $ne: null })).status, 404)
  })

  await t.test("only the owner manages companies", async () => {
    const input = {
      name: "Acme Shoes", code: "acme",
      adminName: "Acme Admin", adminEmail: "boss@example.com", adminPassword: PASSWORD,
    }
    assert.equal((await call(null, "GET", "/platform/companies")).status, 401)
    assert.equal((await call(sina, "GET", "/platform/companies")).status, 401)
    assert.equal((await call(sina, "POST", "/platform/companies", input)).status, 401)

    const wrong = await call(null, "POST", "/platform/login", { email: "owner@example.com", password: "no" })
    assert.equal(wrong.status, 401)
    const ok = await call(null, "POST", "/platform/login", { email: "owner@example.com", password: PASSWORD })
    owner = ok.body.token

    const created = await call(owner, "POST", "/platform/companies", input)
    assert.equal(created.status, 201)
    assert.equal(created.body.code, "ACME")
    acmeId = created.body.id
    assert.equal((await call(owner, "POST", "/platform/companies", input)).status, 409)
    assert.equal((await call(owner, "POST", "/platform/companies", { ...input, code: "a b" })).status, 400)
    assert.equal((await call(owner, "GET", "/platform/companies")).body.length, 2)

    // Owner tokens open no company's data
    assert.equal((await call(owner, "GET", "/products")).status, 401)
  })

  await t.test("the same email is a different account in each company", async () => {
    const session = await login("ACME")
    assert.equal(session.status, 200)
    assert.equal(session.body.user.name, "Acme Admin")
    acme = session.body.token
    assert.equal((await call(sina, "GET", "/auth/me")).body.user.name, "Old Admin")
    assert.equal((await call(acme, "GET", "/auth/me")).body.user.name, "Acme Admin")
  })

  await t.test("a product code belongs to one product of a company", async () => {
    const add = (token, body) => call(token, "POST", "/products", body)
    const bag = (await add(acme, { name: "Coded bag", code: " BAG-01 " })).body
    assert.equal(bag.code, "BAG-01")
    const taken = await add(acme, { name: "Coded belt", code: "bag-01" })
    assert.equal(taken.status, 409)
    assert.match(taken.body.message, /Coded bag/)
    // Any number of products can go without a code
    const belt = (await add(acme, { name: "Coded belt", code: "" })).body
    const hat = await add(acme, { name: "Coded hat" })
    assert.deepEqual([belt.code, hat.status], [undefined, 201])

    const edit = (id, body) => call(acme, "PATCH", `/products/${id}`, body)
    assert.equal((await edit(belt._id, { code: "BAG-01" })).status, 409)
    assert.equal((await edit(bag._id, { code: "bag-01" })).status, 200) // its own code
    assert.equal((await edit(bag._id, { code: "" })).status, 200)
    assert.equal((await edit(belt._id, { code: "BAG-01" })).status, 200)
    assert.equal((await call(acme, "GET", `/products/${bag._id}`)).body.code, undefined)

    const elsewhere = await add(sina, { name: "Coded bag", code: "BAG-01" })
    assert.equal(elsewhere.status, 201)
    for (const id of [bag._id, belt._id, hat.body._id]) await call(acme, "DELETE", `/products/${id}`)
    await call(sina, "DELETE", `/products/${elsewhere.body._id}`)
  })

  await t.test("a new company gets its unique indexes", async () => {
    const db = mongoose.connection.useDb(`${mongoose.connection.name}_${acmeId}`).db
    const unique = async (name) =>
      (await db.collection(name).indexes()).filter((i) => i.unique).map((i) => Object.keys(i.key)[0]).sort()
    assert.deepEqual(await unique("users"), ["email", "employee", "phone"])
    assert.deepEqual(await unique("sales"), ["clientRef", "invoiceNumber"])
    assert.deepEqual(await unique("stores"), ["code"])
    assert.deepEqual(await unique("products"), ["code", "pedsItemId"])
    assert.deepEqual(await unique("einvoices"), ["invoiceNumber", "sale"])
  })

  await t.test("no company sees or changes another's data", async () => {
    const setup = async (token, name) => {
      const category = await call(token, "POST", "/categories", { name: `${name} category` })
      const product = await call(token, "POST", "/products", {
        name: `${name} product`, category: category.body._id, price: { amount: 10 },
      })
      assert.equal(product.status, 201, JSON.stringify(product.body))
      // The same store code in both companies is fine
      const store = await call(token, "POST", "/stores", {
        name: `${name} store`, code: "DTN", address: "Addis",
        items: [{ item_id: product.body._id, quantity: 100, price: 10 }],
      })
      assert.equal(store.status, 201, JSON.stringify(store.body))
      return { product: product.body, store: store.body }
    }
    await mongoose.connection.db.collection("currencyrates").insertOne({
      base: "USD", date: new Date(), rates: { eur: 0.9, usd: 1, birr: 145, visa: 1, gbp: 0.8 },
    })
    await mongoose.connection.useDb(`${mongoose.connection.name}_${acmeId}`).db
      .collection("currencyrates").insertOne({
        base: "USD", date: new Date(), rates: { eur: 0.9, usd: 1, birr: 150, visa: 1, gbp: 0.8 },
      })
    const a = await setup(sina, "Sina")
    const b = await setup(acme, "Acme")

    for (const [method, path, body] of [
      ["GET", `/products/${a.product._id}`],
      ["PATCH", `/products/${a.product._id}`, { name: "stolen" }],
      ["DELETE", `/products/${a.product._id}`],
      ["GET", `/stores/${a.store._id}`],
      ["PUT", `/stores/${a.store._id}`, { name: "stolen" }],
      ["DELETE", `/stores/${a.store._id}`],
    ]) {
      assert.equal((await call(acme, method, path, body)).status, 404, `${method} ${path}`)
    }

    // Many sales at once, as photo uploads: the parser must not mix companies up
    const sell = (token, { product, store }) => {
      const form = new FormData()
      form.append("data", JSON.stringify({
        store: store._id, items: [{ item_id: product._id, quantity: 1, usd: 10, price: 10 }],
      }))
      form.append("image_0", new Blob(["x".repeat(50000)], { type: "image/png" }), "a.png")
      return call(token, "POST", "/sales", form)
    }
    const results = await Promise.all(
      Array.from({ length: 40 }, (_, i) => (i % 2 ? sell(sina, a) : sell(acme, b)))
    )
    assert.deepEqual(results.filter((r) => r.status !== 201).map((r) => r.body), [])

    const lists = await Promise.all(
      Array.from({ length: 40 }, (_, i) => call(i % 2 ? sina : acme, "GET", "/sales"))
    )
    lists.forEach(({ body }, i) => {
      assert.equal(body.length, 20)
      const mine = i % 2 ? "Sina" : "Acme"
      assert.ok(body.every((s) => s.store.name === `${mine} store` && s.items[0].item_id.name === `${mine} product`))
    })

    for (const path of ["/users", "/products", "/stores", "/categories", "/sales", "/stock", "/stockouts",
      "/goodIns", "/transfers", "/product-groups", "/sub-categories",
      "/dashboard/daily-sales", "/reports?type=sales&startDate=2020-01-01&endDate=2100-01-01"]) {
      const { status, body } = await call(acme, "GET", path)
      assert.equal(status, 200, `${path}: ${JSON.stringify(body)}`)
      assert.doesNotMatch(JSON.stringify(body), /Sina|Existing bags|Old Admin/, path)
    }

    for (const sale of [...lists[0].body]) {
      assert.equal((await call(acme, "DELETE", `/sales/${sale._id}`)).status, 200)
    }
    assert.equal((await call(sina, "GET", "/sales")).body.length, 20)
    for (let i = 0; i < 50 && photos() > 20; i++) await new Promise((r) => setTimeout(r, 20))
    assert.equal(photos(), 20, "deleting sales removes only their own photos")
  })

  await t.test("a made-up image path can't delete other files", async () => {
    const { deleteSaleImage } = await import("../src/middleware/upload.js")
    fs.writeFileSync("keep.txt", "x")
    fs.writeFileSync("uploads/products/keep.png", "x")
    for (const target of [path.resolve("keep.txt"), "keep.txt", "/uploads/sales/../../keep.txt",
      "/uploads/products/keep.png", { path: "x" }]) deleteSaleImage(target)
    await new Promise((r) => setTimeout(r, 100))
    assert.ok(fs.existsSync("keep.txt") && fs.existsSync("uploads/products/keep.png"))
  })

  await t.test("accounts created by an admin stay in that company", async () => {
    const { body: employee } = await call(acme, "POST", "/hr/employees", {
      name: "Acme Stock", email: "stock@acme.com", role: "stock", startDate: "2026-01-01", baseSalary: 1,
    })
    // Another company's employee doesn't exist here
    const account = { employee: employee._id, password: PASSWORD }
    assert.equal((await call(sina, "POST", "/auth/register", account)).status, 404)
    const created = await call(acme, "POST", "/auth/register", account)
    assert.equal(created.status, 200)
    assert.equal((await login("ACME", "stock@acme.com")).status, 200)
    assert.equal((await login("SINA", "stock@acme.com")).status, 401)
  })

  await t.test("a token without a company is refused", async () => {
    const jwt = (await import("jsonwebtoken")).default
    const old = jwt.sign({ sub: "6500000000000000000000aa", role: "admin" }, "test-only")
    assert.equal((await call(old, "GET", "/products")).status, 401)
  })

  await t.test("suspending a company ends its sessions until it is reactivated", async () => {
    const set = (isActive) => call(owner, "PATCH", `/platform/companies/${acmeId}`, { isActive })
    assert.equal((await set(false)).status, 200)
    assert.equal((await call(acme, "GET", "/products")).status, 401)
    assert.equal((await login("ACME")).status, 404)
    assert.equal((await call(sina, "GET", "/products")).status, 200)
    assert.equal((await set(true)).status, 200)
    assert.equal((await call(acme, "GET", "/products")).status, 200)
  })

  await t.test("model calls outside a company fail instead of guessing", async () => {
    const Sale = (await import("../src/models/Sale.js")).default
    assert.throws(() => Sale.find(), /No company selected/)
  })
})
