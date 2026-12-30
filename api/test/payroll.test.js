import test from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_SETTINGS, employedDays, incomeTax, payLine, payTotals, settingsProblem } from "../src/services/payroll.js"

const settings = DEFAULT_SETTINGS
const period = "2026-11" // 30 days
const employee = (extra = {}) => ({
  _id: "e1", name: "Abebe", status: "active", startDate: "2020-01-01",
  baseSalary: 10000, allowances: [], hasPension: true, ...extra,
})

test("income tax by bracket", () => {
  const tax = (amount) => incomeTax(amount, settings.brackets)
  assert.equal(tax(0), 0)
  assert.equal(tax(2000), 0)
  assert.equal(tax(4000), 300)
  assert.equal(tax(7000), 900)
  assert.equal(tax(10000), 1650)
  assert.equal(tax(14000), 2850)
  assert.equal(tax(20000), 4950)
})

test("a plain month", () => {
  const line = payLine({ employee: employee(), period, settings })
  assert.equal(line.gross, 10000)
  assert.equal(line.tax, 1650)
  assert.equal(line.employeePension, 700)
  assert.equal(line.employerPension, 1100)
  assert.equal(line.net, 7650)
  assert.equal(payTotals([line, line]).cost, 22200)
})

test("allowances: pension is on the basic salary, untaxed ones only add to gross", () => {
  const line = payLine({
    employee: employee({ allowances: [
      { name: "House", amount: 1000, taxable: true }, { name: "Transport", amount: 600, taxable: false },
    ] }),
    period, settings,
  })
  assert.equal(line.taxable, 11000)
  assert.equal(line.gross, 11600)
  assert.equal(line.tax, 1950)
  assert.equal(line.employeePension, 700)
  assert.equal(line.net, 8950)
})

test("part months and unpaid days", () => {
  assert.deepEqual(employedDays(employee({ startDate: "2026-11-16" }), period), { daysEmployed: 15, daysInMonth: 30 })
  assert.equal(employedDays(employee({ startDate: "2026-12-01" }), period).daysEmployed, 0)
  assert.equal(employedDays(employee({ status: "left", endDate: "2026-11-10" }), period).daysEmployed, 10)
  assert.equal(employedDays(employee({ status: "left", endDate: "2026-10-31" }), period).daysEmployed, 0)
  assert.equal(payLine({ employee: employee({ startDate: "2026-11-16" }), period, settings }).basic, 5000)
  assert.equal(payLine({ employee: employee({ baseSalary: 2600 }), period, settings, inputs: { unpaidDays: 2 } }).basic, 2400)
})

test("advances", () => {
  const advances = [
    { _id: "a", amount: 1000, repaid: 800, monthlyRepayment: 500 },
    { _id: "b", amount: 3000, repaid: 0, monthlyRepayment: 1000 },
  ]
  const line = payLine({ employee: employee(), period, settings, advances })
  assert.equal(line.advance, 1200)
  assert.deepEqual(line.advances, [{ id: "a", amount: 200 }, { id: "b", amount: 1000 }])
  const more = payLine({ employee: employee(), period, settings, advances, inputs: { advanceOverride: 2200 } })
  assert.deepEqual(more.advances, [{ id: "a", amount: 200 }, { id: "b", amount: 2000 }])
  assert.equal(payLine({ employee: employee(), period, settings, advances, inputs: { advanceOverride: 0 } }).net, 7650)
  assert.throws(() => payLine({ employee: employee(), period, settings, advances, inputs: { advanceOverride: 9999 } }), /still owed/)
  assert.throws(() => payLine({ employee: employee(), period, settings, inputs: { otherDeduction: 9000 } }), /more than the pay/)
})

test("settings are checked", () => {
  assert.equal(settingsProblem(settings), null)
  assert.match(settingsProblem({ ...settings, brackets: [{ upTo: 5, rate: 0 }] }), /no upper limit/)
  assert.match(settingsProblem({ ...settings, brackets: [{ upTo: 5, rate: 0 }, { upTo: 5, rate: 1 }, { upTo: null, rate: 2 }] }), /higher/)
  assert.match(settingsProblem({ ...settings, employeePension: 700 }), /Pension/)
})
