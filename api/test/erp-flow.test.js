/*
 * HR, payroll and finance through the API. Same rules as companies.test.js:
 * needs TEST_MONGO_URI, whose name must end in "_test", and ERASES its own
 * database named after that one.
 */
import test, { after } from "node:test"
import assert from "node:assert/strict"
import process from "node:process"

const uri = process.env.TEST_MONGO_URI
const options = { skip: uri ? false : "TEST_MONGO_URI is not set" }
const PASSWORD = "test-password-1"
const base = "http://127.0.0.1:38919"
let mongoose

async function call(token, method, path, body) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json().catch(() => null) }
}

async function erase() {
  if (!mongoose.connection.name.endsWith("_erp_test")) throw new Error("Not the test database")
  await mongoose.connection.dropDatabase()
}

after(async () => {
  if (!mongoose) return
  await erase()
  await mongoose.disconnect()
})

test("erp", options, async (t) => {
  if (!/_test(\?|$)/.test(uri)) throw new Error('The TEST_MONGO_URI database must end in "_test"')
  Object.assign(process.env, {
    MONGO_URI: uri.replace(/_test(?=\?|$)/, "_erp_test"),
    JWT_SECRET: "test-only", PORT: "38919", TELEGRAM_BOT_TOKEN: "", EINVOICE_PROVIDER: "off", DEMO_MODE: "",
  })
  mongoose = (await import("mongoose")).default
  const bcrypt = (await import("bcryptjs")).default
  await mongoose.connect(process.env.MONGO_URI)
  await erase()
  const password = await bcrypt.hash(PASSWORD, 4)
  const store = new mongoose.Types.ObjectId()
  const db = mongoose.connection.db
  await db.collection("users").insertMany(["admin", "hr", "finance", "stock", "sales"].map((role) => ({
    name: role, email: `${role}@example.com`, password, role, is_active: true,
    ...(role === "sales" ? { store } : {}),
  })))
  await db.collection("stores").insertOne({ _id: store, name: "Bole", code: "BOLE", address: "x", items: [] })
  const sale = (n, date, usd, birr, more = {}) => ({
    invoiceNumber: `T-${n}`, store, items: [], totalAmount: usd, rates: { birr }, date_time: new Date(date), ...more,
  })
  await db.collection("sales").insertMany([
    sale(1, "2026-10-31T22:00:00Z", 100, 150), // already 1 November in Addis Ababa
    sale(2, "2026-11-10T09:00:00Z", 10, 150),
    sale(3, "2026-11-30T22:00:00Z", 999, 150), // 1 December there
    sale(4, "2026-11-11T09:00:00Z", 500, 150, { source: "peds", pedsStatus: "voided" }),
    sale(5, "2026-11-12T09:00:00Z", 7, 1), // saved without a real rate
  ])
  await mongoose.disconnect()

  await import("../src/app.js")
  for (let i = 0; i < 100; i++) {
    const up = await call(null, "GET", "/none").catch(() => null)
    if (up && (await mongoose.connection.db?.collection("companies").countDocuments())) break
    await new Promise((r) => setTimeout(r, 50))
  }
  // Same as the server does at startup: duplicates are only refused once indexes exist
  const { prepareCompanyDatabase } = await import("../src/tenancy/model.js")
  await prepareCompanyDatabase({ isMain: true })
  const as = {}
  for (const role of ["admin", "hr", "finance", "stock", "sales"]) {
    const { body } = await call(null, "POST", "/auth/login", { company: "SINA", identifier: `${role}@example.com`, password: PASSWORD })
    as[role] = body.token
    assert.ok(as[role], role)
  }

  await t.test("each role reaches only its own part", async () => {
    const allowed = {
      "/hr/employees": ["admin", "hr", "finance"],
      "/payroll/runs": ["admin", "hr", "finance"],
      "/finance/entries?from=2026-01-01&to=2026-01-02": ["admin", "finance"],
      "/users": ["admin"],
      "/products": ["admin", "stock", "sales"],
      "/sales": ["admin", "stock", "sales"],
      "/stores": ["admin", "stock", "sales", "finance"],
    }
    for (const [path, roles] of Object.entries(allowed)) {
      for (const role of Object.keys(as)) {
        const { status } = await call(as[role], "GET", path)
        assert.equal(status !== 403, roles.includes(role), `${role} ${path}: ${status}`)
      }
      assert.equal((await call(null, "GET", path)).status, 401)
    }
    assert.equal((await call(as.stock, "POST", "/users", { name: "x", password: "x", role: "admin" })).status, 403)
    assert.equal((await call(as.finance, "POST", "/hr/employees", { name: "x" })).status, 403)
    assert.equal((await call(as.finance, "POST", "/stores", { name: "x" })).status, 403)
  })

  await t.test("an account comes from an employee", async () => {
    const hire = async (more) => (await call(as.hr, "POST", "/hr/employees", { startDate: "2026-11-01", baseSalary: 1, employeeNo: more.name, role: "stock", ...more })).body
    const open = (more, token = as.admin) => call(token, "POST", "/auth/register", { password: PASSWORD, ...more })
    const login = async (identifier) => (await call(null, "POST", "/auth/login", { company: "SINA", identifier, password: PASSWORD })).status

    const kebede = await hire({ name: "Kebede", phone: "+251 911-22 33 44", email: "k@example.com", role: "hr" })
    // What is typed in for the person counts for nothing
    assert.equal((await open({ name: "New", email: "n@example.com" })).status, 400)
    assert.equal((await open({ employee: kebede._id }, as.hr)).status, 403)
    const made = await open({ employee: kebede._id, role: "admin", name: "Other", email: "other@example.com" })
    assert.equal(made.status, 200, JSON.stringify(made.body))
    const { id, name, email, phone, role } = made.body.user
    assert.deepEqual({ name, email, phone, role }, { name: "Kebede", email: "k@example.com", phone: "+251911223344", role: "hr" })
    assert.equal(await login("k@example.com"), 200)
    assert.equal(await login("+251 911 22 33 44"), 200)
    assert.equal((await open({ employee: kebede._id })).status, 409)
    const listed = (await call(as.admin, "GET", "/users")).body.find((u) => u._id === id)
    assert.equal(listed.employee.employeeNo, "Kebede")
    assert.equal(listed.password, undefined)

    const silent = await hire({ name: "Silent" })
    assert.match((await open({ employee: silent._id })).body.message, /no phone number or email/)
    const same = await hire({ name: "Same", phone: "+251911223344" })
    assert.equal((await open({ employee: same._id })).status, 409)
    const worker = await hire({ name: "Worker", phone: "0933000000", role: "" })
    assert.match((await open({ employee: worker._id })).body.message, /Choose a role/)
    const hr = (body) => call(as.hr, "PATCH", `/hr/employees/${worker._id}`, body)
    assert.equal((await hr({ role: "admin" })).status, 400)
    assert.equal((await hr({ role: "sales", store: "" })).status, 400)
    assert.equal((await hr({ role: "sales", store })).status, 200)
    const seller = (await open({ employee: worker._id })).body
    assert.deepEqual([seller.user.role, seller.user.store], ["sales", String(store)])
    // From here only an admin decides, and it counts for who is signed in
    assert.equal((await hr({ role: "finance" })).status, 403)
    assert.equal((await hr({ role: "" })).status, 400)
    assert.equal((await hr({ position: "Seller", role: "sales", store })).status, 200)
    assert.equal((await call(seller.token, "GET", "/hr/employees")).status, 403)
    assert.equal((await call(as.admin, "PATCH", `/hr/employees/${worker._id}`, { role: "finance" })).status, 200)
    const changed = (await call(seller.token, "GET", "/auth/me")).body.user
    assert.deepEqual([changed.role, changed.store], ["finance", undefined])
    assert.equal((await call(seller.token, "GET", "/hr/employees")).status, 200)
    assert.equal((await call(as.hr, "GET", `/hr/employees/${worker._id}`)).body.hasAccount, true)
    assert.deepEqual(Object.keys((await call(as.hr, "GET", "/hr/stores")).body[0]).sort(), ["_id", "name"])
    await call(as.admin, "DELETE", `/users/${seller.user.id}`)

    const gone = await hire({ name: "Gone", phone: "0911000000", status: "left", endDate: "2026-11-02" })
    assert.equal((await open({ employee: gone._id })).status, 409)
    assert.equal((await open({ employee: id })).status, 404)

    // HR corrects the employee, and the account follows
    const change = (more) => call(as.hr, "PATCH", `/hr/employees/${kebede._id}`, more)
    assert.equal((await change({ name: "Kebede A.", email: "", phone: "0922000000" })).status, 200)
    assert.equal(await login("0922000000"), 200)
    assert.equal(await login("k@example.com"), 401)
    assert.equal((await change({ phone: "" })).status, 400)
    assert.equal((await change({ phone: "", email: "hr@example.com" })).status, 409)
    assert.equal((await call(as.hr, "GET", `/hr/employees/${kebede._id}`)).body.phone, "0922000000")
    await call(as.admin, "PATCH", `/users/${id}`, { name: "Changed", is_active: false })
    const account = (await call(as.admin, "GET", "/users")).body.find((u) => u._id === id)
    assert.deepEqual([account.name, account.is_active], ["Kebede A.", false])

    // Leaving switches the account off, also where they are already signed in
    const activate = () => call(as.admin, "PATCH", `/users/${id}`, { is_active: true })
    assert.equal((await activate()).status, 200)
    const { token } = (await call(null, "POST", "/auth/login", { company: "SINA", identifier: "0922000000", password: PASSWORD })).body
    assert.equal((await call(token, "GET", "/hr/employees")).status, 200)
    assert.equal((await change({ status: "left", endDate: "2026-11-30" })).status, 200)
    assert.equal(await login("0922000000"), 403)
    assert.equal((await call(token, "GET", "/hr/employees")).status, 401)
    assert.match((await activate()).body.message, /marked as left/)
    assert.equal((await change({ status: "active" })).status, 200)
    assert.equal(await login("0922000000"), 403)
    assert.equal((await activate()).status, 200)
    assert.equal(await login("0922000000"), 200)

    assert.equal((await call(as.hr, "DELETE", `/hr/employees/${kebede._id}`)).status, 409)
    assert.equal((await call(as.admin, "DELETE", `/users/${id}`)).status, 200)
    for (const { _id } of [kebede, silent, same, worker, gone]) {
      assert.equal((await call(as.hr, "DELETE", `/hr/employees/${_id}`)).status, 200)
    }
  })

  await t.test("an account from before HR is linked to its employee", async () => {
    const users = mongoose.connection.db.collection("users")
    const { password } = await users.findOne({ role: "sales" })
    const add = async (more) => String((await users.insertOne({ name: "Old", password, is_active: true, ...more })).insertedId)
    const hire = async (more) => (await call(as.hr, "POST", "/hr/employees", { startDate: "2026-11-01", baseSalary: 1, ...more })).body._id
    const link = (id, employee, token = as.admin) => call(token, "POST", `/users/${id}/link`, { employee })
    const login = async (identifier) => (await call(null, "POST", "/auth/login", { company: "SINA", identifier, password: PASSWORD })).body
    const seller = await add({ email: "old@example.com", role: "sales", store })
    const keeper = await add({ phone: "0944000001", role: "stock" })
    const almaz = await hire({ name: "Almaz", phone: "0944 000 002" })
    const biruk = await hire({ name: "Biruk", email: "biruk@example.com", role: "finance" })

    assert.equal((await link(seller, almaz, as.hr)).status, 403)
    assert.equal((await link(seller)).status, 400)
    assert.equal((await link(seller, seller)).status, 404)
    const admin = await users.findOne({ role: "admin" })
    assert.equal((await link(admin._id, almaz)).status, 400)

    // HR had no role or email: they come from the account, which keeps its password
    assert.equal((await link(seller, almaz)).status, 200)
    const { user } = await login("old@example.com")
    assert.deepEqual([user.id, user.name, user.phone, user.role, user.store], [seller, "Almaz", "0944000002", "sales", String(store)])
    const { body: employee } = await call(as.hr, "GET", `/hr/employees/${almaz}`)
    assert.deepEqual([employee.email, employee.role, employee.store.name, employee.hasAccount], ["old@example.com", "sales", "Bole", true])
    assert.equal((await link(seller, biruk)).status, 409)
    assert.equal((await link(keeper, almaz)).status, 409)

    // Where HR says something else, HR counts
    assert.equal((await link(keeper, biruk)).status, 200)
    assert.equal((await login("0944000001")).user.role, "finance")
    assert.equal((await login("biruk@example.com")).user.id, keeper)

    for (const id of [seller, keeper]) await call(as.admin, "DELETE", `/users/${id}`)
    for (const id of [almaz, biruk]) assert.equal((await call(as.hr, "DELETE", `/hr/employees/${id}`)).status, 200)
  })

  let abebe, sara, advance, run
  await t.test("employees and departments", async () => {
    const department = (await call(as.hr, "POST", "/hr/departments", { name: "Workshop" })).body
    assert.equal((await call(as.hr, "POST", "/hr/departments", { name: "Workshop" })).status, 409)
    const input = { name: "Abebe", department: department._id, startDate: "2024-01-01", baseSalary: 10000, gender: "", contractEnd: "" }
    abebe = (await call(as.hr, "POST", "/hr/employees", input)).body
    assert.equal(abebe.employeeNo, "EMP-001")
    sara = (await call(as.hr, "POST", "/hr/employees", { name: "Sara", startDate: "2026-11-16", baseSalary: 6000 })).body
    assert.equal(sara.employeeNo, "EMP-002")
    assert.equal((await call(as.hr, "POST", "/hr/employees", { name: "No date", baseSalary: 1 })).status, 400)
    assert.equal((await call(as.hr, "POST", "/hr/employees", { ...input, name: "B", baseSalary: -1 })).status, 400)
    assert.equal((await call(as.hr, "PATCH", `/hr/employees/${sara._id}`, { status: "left" })).status, 400)
    assert.equal((await call(as.hr, "DELETE", `/hr/departments/${department._id}`)).status, 409)
    assert.equal((await call(as.hr, "GET", "/hr/departments")).body[0].employees, 1)
    const { body } = await call(as.hr, "POST", `/hr/employees/${abebe._id}/records`, { date: "2026-11-01", type: "note", note: "Hi" })
    assert.equal(body.records.length, 1)
  })

  await t.test("contract documents", async () => {
    const path = `/hr/employees/${abebe._id}/documents`
    const upload = async (token, name, content, to = path) => {
      const form = new FormData()
      if (name) form.append("file", new Blob([content], { type: "application/pdf" }), name)
      const res = await fetch(`${base}/api${to}`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form })
      return { status: res.status, body: await res.json() }
    }
    const pdf = "%PDF-1.4 the contract"
    const made = await upload(as.hr, "ውል 2026.pdf", pdf)
    assert.equal(made.status, 201, JSON.stringify(made.body))
    assert.equal(made.body.name, "ውል 2026.pdf")

    const { body: list } = await call(as.admin, "GET", path)
    assert.equal(list.length, 1)
    assert.equal(list[0].uploadedBy, "hr")
    assert.equal(list[0].data, undefined, "the list must not carry the files")
    const file = `${path}/${list[0]._id}`
    const res = await fetch(`${base}/api${file}`, { headers: { Authorization: `Bearer ${as.hr}` } })
    assert.equal(res.headers.get("content-type"), "application/pdf")
    assert.equal(await res.text(), pdf)

    for (const role of ["finance", "stock", "sales"]) {
      assert.equal((await call(as[role], "GET", path)).status, 403, role)
      assert.equal((await call(as[role], "GET", file)).status, 403, role)
      assert.equal((await upload(as[role], "a.pdf", pdf)).status, 403, role)
      assert.equal((await call(as[role], "DELETE", file)).status, 403, role)
    }
    assert.equal((await call(null, "GET", file)).status, 401)
    // Not through another employee either
    assert.equal((await call(as.hr, "GET", `/hr/employees/${sara._id}/documents/${list[0]._id}`)).status, 404)

    assert.equal((await upload(as.hr, "page.html", "<script>1</script>")).status, 400)
    assert.equal((await upload(as.hr, "fake.pdf", "<script>1</script>")).status, 400)
    assert.equal((await upload(as.hr, "empty.pdf", "")).status, 400)
    assert.equal((await upload(as.hr, null)).status, 400)
    const large = await upload(as.hr, "large.pdf", pdf + "x".repeat(10 * 1024 * 1024))
    assert.equal(large.status, 400)
    assert.match(large.body.message, /10 MB/)
    assert.equal((await upload(as.hr, "a.pdf", pdf, `/hr/employees/${list[0]._id}/documents`)).status, 404)

    assert.equal((await call(as.hr, "DELETE", file)).status, 200)
    assert.equal((await call(as.hr, "GET", path)).body.length, 0)

    // They go with the employee
    const temp = (await call(as.hr, "POST", "/hr/employees", { name: "Temp", startDate: "2026-11-01", baseSalary: 1 })).body
    assert.equal((await upload(as.hr, "a.pdf", pdf, `/hr/employees/${temp._id}/documents`)).status, 201)
    assert.equal(await mongoose.connection.db.collection("employeedocuments").countDocuments(), 1)
    assert.equal((await call(as.hr, "DELETE", `/hr/employees/${temp._id}`)).status, 200)
    assert.equal(await mongoose.connection.db.collection("employeedocuments").countDocuments(), 0)
  })

  await t.test("a payroll from draft to paid", async () => {
    advance = (await call(as.hr, "POST", "/payroll/advances", { employee: abebe._id, date: "2026-11-02", amount: 3000, monthlyRepayment: 1000 })).body
    const made = await call(as.hr, "POST", "/payroll/runs", { period: "2026-11" })
    assert.equal(made.status, 201)
    run = made.body
    assert.equal((await call(as.hr, "POST", "/payroll/runs", { period: "2026-11" })).status, 409)
    const line = (name) => run.lines.find((l) => l.name === name)
    assert.equal(line("Abebe").net, 6650)
    assert.equal(line("Sara").basic, 3000)

    run = (await call(as.hr, "PATCH", `/payroll/runs/${run._id}/lines/${abebe._id}`, { overtime: 1000 })).body
    assert.equal(line("Abebe").net, 7350)
    assert.equal((await call(as.hr, "PATCH", `/payroll/runs/${run._id}/lines/${abebe._id}`, { otherDeduction: 99999 })).status, 400)
    // Recalculating keeps what was typed in
    run = (await call(as.hr, "POST", `/payroll/runs/${run._id}/refresh`)).body
    assert.equal(line("Abebe").overtime, 1000)

    const approve = (token, updatedAt = run.updatedAt) => call(token, "POST", `/payroll/runs/${run._id}/approve`, { updatedAt })
    assert.equal((await approve(as.hr)).status, 403)
    assert.equal((await approve(as.finance, "2020-01-01T00:00:00Z")).status, 409)
    assert.equal((await call(as.finance, "POST", `/payroll/runs/${run._id}/pay`, { paidOn: "2026-11-30" })).status, 409)
    assert.equal((await approve(as.finance)).status, 200)
    const repaid = async () => (await call(as.hr, "GET", "/payroll/advances")).body[0].repaid
    assert.equal(await repaid(), 1000)
    assert.equal((await call(as.hr, "PATCH", `/payroll/runs/${run._id}/lines/${abebe._id}`, { bonus: 1 })).status, 409)
    assert.equal((await call(as.hr, "DELETE", `/payroll/advances/${advance._id}`)).status, 409)

    run = (await call(as.finance, "POST", `/payroll/runs/${run._id}/reopen`)).body
    assert.equal(await repaid(), 0)
    assert.equal((await approve(as.finance)).status, 200)
    assert.equal((await approve(as.finance)).status, 409)
    assert.equal(await repaid(), 1000)
    assert.equal((await call(as.finance, "POST", `/payroll/runs/${run._id}/pay`, { paidOn: "2026-11-30" })).status, 200)
    assert.equal((await call(as.hr, "DELETE", `/payroll/runs/${run._id}`)).status, 409)
    assert.equal((await call(as.hr, "DELETE", `/hr/employees/${abebe._id}`)).status, 409)
  })

  await t.test("a missing advance stops the approval", async () => {
    const other = (await call(as.hr, "POST", "/payroll/advances", { employee: sara._id, date: "2026-12-01", amount: 100 })).body
    const december = (await call(as.hr, "POST", "/payroll/runs", { period: "2026-12" })).body
    await call(as.hr, "DELETE", `/payroll/advances/${other._id}`)
    const { status } = await call(as.admin, "POST", `/payroll/runs/${december._id}/approve`, { updatedAt: december.updatedAt })
    assert.equal(status, 409)
    assert.equal((await call(as.hr, "GET", `/payroll/runs/${december._id}`)).body.status, "draft")
    const advances = (await call(as.hr, "GET", "/payroll/advances")).body
    assert.equal(advances[0].repaid, 1000)
  })

  await t.test("tax settings", async () => {
    const settings = (await call(as.hr, "GET", "/payroll/settings")).body
    assert.equal(settings.brackets.length, 6)
    assert.equal((await call(as.hr, "PUT", "/payroll/settings", settings)).status, 403)
    assert.equal((await call(as.finance, "PUT", "/payroll/settings", { ...settings, brackets: [] })).status, 400)
    const saved = await call(as.finance, "PUT", "/payroll/settings", { ...settings, workingDays: 30 })
    assert.equal(saved.body.workingDays, 30)
  })

  const saveEntry = async (fields, { id, name = "receipt.pdf", content = "%PDF-1.4 receipt", token = as.finance } = {}) => {
    const form = new FormData()
    for (const [key, value] of Object.entries(fields)) form.append(key, value)
    if (name) form.append("file", new Blob([content]), name)
    const res = await fetch(`${base}/api/finance/entries${id ? `/${id}` : ""}`, {
      method: id ? "PATCH" : "POST", headers: { Authorization: `Bearer ${token}` }, body: form,
    })
    return { status: res.status, body: await res.json() }
  }

  await t.test("an expense comes with its receipt", async () => {
    const files = () => mongoose.connection.db.collection("expensereceipts").countDocuments()
    const rent = { kind: "expense", amount: 5, category: "Rent", date: "2026-10-05" }
    const none = await call(as.finance, "POST", "/finance/entries", rent)
    assert.equal(none.status, 400)
    assert.match(none.body.message, /receipt/)
    assert.equal((await saveEntry(rent, { content: "<script>1</script>" })).status, 400)
    assert.equal((await saveEntry(rent, { name: "a.html" })).status, 400)
    assert.equal((await saveEntry(rent, { content: "%PDF-" + "x".repeat(10 * 1024 * 1024) })).status, 400)
    assert.equal((await saveEntry({ ...rent, amount: 0 })).status, 400)
    assert.equal((await saveEntry(rent, { token: as.hr })).status, 403)
    assert.equal(await files(), 0)

    const made = await saveEntry(rent, { name: "ደረሰኝ.pdf" })
    assert.equal(made.status, 201, JSON.stringify(made.body))
    const { _id: id } = made.body
    const get = (token) => fetch(`${base}/api/finance/entries/${id}/receipt`, { headers: { Authorization: `Bearer ${token}` } })
    const file = await get(as.admin)
    assert.equal(file.headers.get("content-type"), "application/pdf")
    assert.ok(file.headers.get("content-disposition").includes(encodeURIComponent("ደረሰኝ.pdf")))
    assert.equal(await file.text(), "%PDF-1.4 receipt")
    assert.equal((await get(as.hr)).status, 403)

    // Editing keeps the receipt, unless another one is sent
    assert.equal((await call(as.finance, "PATCH", `/finance/entries/${id}`, { amount: 6 })).body.receipt.name, "ደረሰኝ.pdf")
    assert.equal((await saveEntry({ amount: 7 }, { id, content: "%PDF-1.4 other" })).status, 200)
    assert.equal(await (await get(as.finance)).text(), "%PDF-1.4 other")
    assert.equal(await files(), 1)
    assert.equal((await call(as.finance, "DELETE", `/finance/entries/${id}`)).status, 200)
    assert.equal(await files(), 0)

    const income = (await call(as.finance, "POST", "/finance/entries", { ...rent, kind: "income" })).body
    assert.equal((await call(as.finance, "GET", `/finance/entries/${income._id}/receipt`)).status, 404)
    assert.equal((await call(as.finance, "PATCH", `/finance/entries/${income._id}`, { kind: "expense" })).status, 400)
    await call(as.finance, "DELETE", `/finance/entries/${income._id}`)

    // Recorded before receipts were asked for
    const old = await mongoose.connection.db.collection("financeentries").insertOne({ ...rent })
    assert.equal((await call(as.finance, "PATCH", `/finance/entries/${old.insertedId}`, { amount: 8 })).status, 200)
    await call(as.finance, "DELETE", `/finance/entries/${old.insertedId}`)
  })

  await t.test("a concession report keeps its own terms", async () => {
    const at = (month) => `/finance/concessions/${month}`
    const first = (await call(as.finance, "GET", at("2026-09"))).body
    assert.deepEqual([first.saved, first.mag, first.concessionRate, first.discountRate, first.vatRate], [false, 382256.87, 40, 5, 15])
    const september = {
      businessName: "Shop", machineNumber: "M1", salesUsd: 17070.25, salesWithVat: 2731239.96, salesBeforeVat: 2374991.26, mag: 1000,
    }
    assert.equal((await call(as.finance, "PUT", at("2026-09"), { ...september, salesUsd: undefined })).status, 400)
    assert.equal((await call(as.finance, "PUT", at("2026-13"), september)).status, 400)
    assert.equal((await call(as.sales, "PUT", at("2026-09"), september)).status, 403)
    assert.equal((await call(as.finance, "PUT", at("2026-09"), september)).status, 200)

    const october = (await call(as.finance, "GET", at("2026-10"))).body
    assert.deepEqual([october.saved, october.businessName, october.mag, october.salesUsd], [false, "Shop", 1000, undefined])
    await call(as.finance, "PUT", at("2026-10"), { ...september, mag: 2000 })
    assert.equal((await call(as.finance, "GET", at("2026-09"))).body.mag, 1000)
    assert.equal((await call(as.finance, "PUT", at("2026-10"), { mag: 3000 })).body.mag, 3000)
  })

  await t.test("the finance summary adds up", async () => {
    const add = (kind, amount, category, date = "2026-11-05") =>
      saveEntry({ kind, amount, category, date }, { name: kind === "expense" ? "receipt.pdf" : null })
    assert.equal((await add("expense", 2000, "Rent")).status, 201)
    await add("expense", 500, "Transport")
    await add("expense", 9999, "Rent", "2026-12-01")
    await add("income", 300, "Other")
    assert.equal((await add("expense", 0, "Rent")).status, 400)
    const { body } = await call(as.finance, "GET", "/finance/summary?from=2026-11-01&to=2026-11-30&tzOffset=-180")
    // Sales 1 and 2 at 150, and sale 5 at the only rate on record (none): left out
    assert.equal(body.totals.sales, 16500)
    assert.equal(body.salesWithoutRate, 1)
    assert.equal(body.totals.expenses, 2500)
    assert.equal(body.totals.otherIncome, 300)
    const paid = (await call(as.finance, "GET", `/payroll/runs/${run._id}`)).body
    assert.equal(body.totals.payroll, paid.totals.cost)
    assert.equal(body.totals.net, Math.round((16800 - 2500 - paid.totals.cost) * 100) / 100)
    assert.equal(body.months.length, 1)
    assert.deepEqual(body.expensesByCategory[0], { name: "Rent", amount: 2000 })
    assert.equal((await call(as.finance, "GET", "/finance/summary?from=x&to=y")).status, 400)
  })
})
