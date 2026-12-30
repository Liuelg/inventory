/*
 * Payroll arithmetic. No database here, see test/payroll.test.js.
 *
 * Defaults: Ethiopian monthly employment income tax since July 2025
 * (Proclamation 1395/2025) and private-organisation pension, 7% from the
 * employee and 11% from the employer, on the basic salary. Tax is on the whole
 * taxable pay: the pension contribution doesn't reduce it.
 */
export const DEFAULT_SETTINGS = Object.freeze({
  brackets: [
    { upTo: 2000, rate: 0 },
    { upTo: 4000, rate: 15 },
    { upTo: 7000, rate: 20 },
    { upTo: 10000, rate: 25 },
    { upTo: 14000, rate: 30 },
    { upTo: null, rate: 35 },
  ],
  employeePension: 7,
  employerPension: 11,
  workingDays: 26,
})

export const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100
const sum = (list, get) => round(list.reduce((total, item) => total + get(item), 0))

/** Each part of the income is taxed at its own bracket's rate. */
export function incomeTax(taxable, brackets) {
  let tax = 0
  let from = 0
  for (const { upTo, rate } of brackets) {
    const to = upTo ?? Infinity
    if (taxable <= from) break
    tax += (Math.min(taxable, to) - from) * (rate / 100)
    from = to
  }
  return round(tax)
}

/** What is wrong with these settings, or null. */
export function settingsProblem({ brackets, employeePension, employerPension, workingDays }) {
  const percent = (value) => typeof value === "number" && value >= 0 && value <= 100
  if (!Array.isArray(brackets) || brackets.length === 0) return "Add at least one tax bracket"
  let previous = 0
  for (const [index, bracket] of brackets.entries()) {
    if (!percent(bracket?.rate)) return "Tax rates must be between 0 and 100"
    if (index === brackets.length - 1) {
      if (bracket.upTo !== null) return "The last bracket must have no upper limit"
    } else if (typeof bracket.upTo !== "number" || !(bracket.upTo > previous)) {
      return "Each bracket must end higher than the one before"
    }
    previous = bracket.upTo
  }
  if (!percent(employeePension) || !percent(employerPension)) {
    return "Pension rates must be between 0 and 100"
  }
  if (!(workingDays >= 1 && workingDays <= 31)) return "Working days must be between 1 and 31"
  return null
}

/** Calendar days of the month the person was employed. */
export function employedDays(employee, period) {
  const [year, month] = period.split("-").map(Number)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const last = `${period}-${String(daysInMonth).padStart(2, "0")}`
  const leaves = employee.status === "left" ? employee.endDate : null
  if (employee.startDate > last || (leaves && leaves < `${period}-01`)) {
    return { daysEmployed: 0, daysInMonth }
  }
  const from = employee.startDate > `${period}-01` ? Number(employee.startDate.slice(8)) : 1
  const to = leaves && leaves < last ? Number(leaves.slice(8)) : daysInMonth
  return { daysEmployed: Math.max(0, to - from + 1), daysInMonth }
}

const EMPTY_INPUTS = {
  unpaidDays: 0, overtime: 0, bonus: 0, otherDeduction: 0, advanceOverride: null, note: "",
}

/**
 * One employee's pay. `advances` are the employee's open ones, oldest first.
 * Throws when the deductions are more than the pay.
 */
export function payLine({ employee, period, settings, advances = [], inputs = {} }) {
  const typed = { ...EMPTY_INPUTS }
  for (const key of Object.keys(EMPTY_INPUTS)) {
    if (inputs[key] !== undefined) typed[key] = inputs[key]
  }

  const { daysEmployed, daysInMonth } = employedDays(employee, period)
  const share = daysEmployed / daysInMonth
  const allowances = (taxable) =>
    round(sum(employee.allowances.filter((a) => a.taxable === taxable), (a) => a.amount) * share)

  const unpaid = (employee.baseSalary / settings.workingDays) * typed.unpaidDays
  const basic = round(Math.max(0, employee.baseSalary * share - unpaid))
  const taxableAllowances = allowances(true)
  const otherAllowances = allowances(false)
  const taxable = round(basic + taxableAllowances + typed.overtime + typed.bonus)
  const gross = round(taxable + otherAllowances)
  const tax = incomeTax(taxable, settings.brackets)
  const pension = (rate) => (employee.hasPension ? round(basic * (rate / 100)) : 0)
  const employeePension = pension(settings.employeePension)

  const beforeAdvance = round(gross - tax - employeePension - typed.otherDeduction)
  if (beforeAdvance < 0) {
    throw new Error(`${employee.name}: deductions are more than the pay`)
  }

  const owed = (advance) => round(advance.amount - advance.repaid)
  const scheduled = sum(advances, (a) => Math.min(owed(a), a.monthlyRepayment))
  let left = typed.advanceOverride ?? Math.min(scheduled, beforeAdvance)
  if (left > sum(advances, owed)) {
    throw new Error(`${employee.name}: that is more than the advance still owed`)
  }
  if (left > beforeAdvance) {
    throw new Error(`${employee.name}: deductions are more than the pay`)
  }
  const advance = round(left)
  const taken = []
  // An override may go past the monthly repayment, but never past what is owed
  for (const item of advances) {
    const limit = typed.advanceOverride === null
      ? Math.min(owed(item), item.monthlyRepayment)
      : owed(item)
    const part = round(Math.min(left, limit))
    if (part <= 0) continue
    taken.push({ id: item._id, amount: part })
    left = round(left - part)
  }

  return {
    employee: employee._id,
    employeeNo: employee.employeeNo,
    name: employee.name,
    department: employee.department?.name,
    position: employee.position,
    tin: employee.tin,
    pensionNo: employee.pensionNo,
    bankName: employee.bankName,
    bankAccount: employee.bankAccount,
    monthlySalary: employee.baseSalary,
    daysEmployed,
    daysInMonth,
    ...typed,
    basic,
    taxableAllowances,
    otherAllowances,
    gross,
    taxable,
    tax,
    employeePension,
    employerPension: pension(settings.employerPension),
    advance,
    advances: taken,
    net: round(beforeAdvance - advance),
  }
}

export function payTotals(lines) {
  const totals = { employees: lines.length }
  for (const key of ["gross", "tax", "employeePension", "employerPension", "advance", "otherDeduction", "net"]) {
    totals[key] = sum(lines, (line) => line[key])
  }
  // What the month costs the company
  totals.cost = round(totals.gross + totals.employerPension)
  return totals
}
