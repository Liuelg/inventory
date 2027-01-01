import Sale from "../models/Sale.js"
import CurrencyRate from "../models/CurrencyRate.js"
import FinanceEntry from "../models/FinanceEntry.js"
import PayrollRun from "../models/PayrollRun.js"
import { round } from "./payroll.js"

const DAY = 24 * 60 * 60 * 1000

function monthsBetween(from, to) {
  const months = []
  let [year, month] = from.split("-").map(Number)
  for (;;) {
    const period = `${year}-${String(month).padStart(2, "0")}`
    if (period > to.slice(0, 7)) return months
    months.push(period)
    if (++month > 12) [year, month] = [year + 1, 1]
  }
}

const sorted = (map) =>
  [...map].map(([name, amount]) => ({ name, amount: round(amount) })).sort((a, b) => b.amount - a.amount)
const add = (map, key, amount) => map.set(key, (map.get(key) || 0) + amount)

/**
 * Money in and out, in birr, for days `from`..`to` where the viewer is.
 * A payroll counts on the day it was paid, like any other expense.
 */
export async function financeSummary({ from, to, tzOffset }) {
  const offset = tzOffset * 60000
  const start = new Date(Date.parse(from) + offset)
  const end = new Date(Date.parse(to) + DAY + offset)
  const range = { $gte: from, $lte: to }

  const [sales, entries, paidRuns, unpaidRuns, latest] = await Promise.all([
    Sale.find({ date_time: { $gte: start, $lt: end }, pedsStatus: { $ne: "voided" } })
      .select("totalAmount rates.birr date_time store").populate("store", "name").lean(),
    FinanceEntry.find({ date: range }).lean(),
    PayrollRun.find({ status: "paid", paidOn: range }).select("period paidOn totals").lean(),
    PayrollRun.find({ status: "approved" }).select("period totals").lean(),
    CurrencyRate.findOne({ "rates.birr": { $gt: 1 } }).sort({ date: -1 }).lean(),
  ])

  const months = new Map(monthsBetween(from, to).map((period) => [
    period, { period, sales: 0, otherIncome: 0, expenses: 0, payroll: 0, net: 0 },
  ]))
  const stores = new Map()
  const income = new Map()
  const expenses = new Map()
  // Sales total in USD at the rate of the day. A rate of 1 means none was known
  let salesWithoutRate = 0

  for (const sale of sales) {
    const rate = sale.rates?.birr > 1 ? sale.rates.birr : latest?.rates.birr
    if (!rate) {
      salesWithoutRate += 1
      continue
    }
    const amount = sale.totalAmount * rate
    const day = new Date(sale.date_time.getTime() - offset).toISOString()
    months.get(day.slice(0, 7)).sales += amount
    add(stores, sale.store?.name || "Unknown store", amount)
  }
  for (const entry of entries) {
    const isIncome = entry.kind === "income"
    months.get(entry.date.slice(0, 7))[isIncome ? "otherIncome" : "expenses"] += entry.amount
    add(isIncome ? income : expenses, entry.category, entry.amount)
  }
  for (const run of paidRuns) months.get(run.paidOn.slice(0, 7)).payroll += run.totals.cost

  const totals = { sales: 0, otherIncome: 0, expenses: 0, payroll: 0 }
  for (const month of months.values()) {
    for (const key of Object.keys(totals)) {
      month[key] = round(month[key])
      totals[key] = round(totals[key] + month[key])
    }
    month.net = round(month.sales + month.otherIncome - month.expenses - month.payroll)
  }

  return {
    from,
    to,
    totals: { ...totals, net: round(totals.sales + totals.otherIncome - totals.expenses - totals.payroll) },
    months: [...months.values()],
    salesByStore: sorted(stores),
    incomeByCategory: sorted(income),
    expensesByCategory: sorted(expenses),
    unpaidPayroll: unpaidRuns.map(({ _id, period, totals }) => ({ _id, period, cost: totals.cost })),
    salesWithoutRate,
  }
}
