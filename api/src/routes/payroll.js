import { Router } from "express"
import Employee, { DATE } from "../models/Employee.js"
import PayrollRun from "../models/PayrollRun.js"
import PayrollSettings from "../models/PayrollSettings.js"
import SalaryAdvance from "../models/SalaryAdvance.js"
import { requireRole } from "../middleware/auth.js"
import {
  DEFAULT_SETTINGS, employedDays, payLine, payTotals, settingsProblem,
} from "../services/payroll.js"
import { found, handle, HttpError, pick } from "./helpers.js"

const router = Router()
router.use(requireRole("admin", "hr", "finance"))
// HR prepares a payroll; approving and paying it is up to someone else
const canApprove = requireRole("admin", "finance")

const SETTINGS = ["brackets", "employeePension", "employerPension", "workingDays"]

async function currentSettings() {
  const saved = await PayrollSettings.findById("settings").lean()
  return pick(saved ?? DEFAULT_SETTINGS, SETTINGS)
}

/** Works the pay out again from today's employee details and open advances. */
async function buildLines({ period, settings, previous = [] }) {
  const [employees, advances] = await Promise.all([
    Employee.find().sort({ name: 1 }).populate("department", "name").lean(),
    SalaryAdvance.find({ $expr: { $lt: ["$repaid", "$amount"] } }).sort({ date: 1, _id: 1 }).lean(),
  ])
  const inputs = new Map(previous.map((line) => [String(line.employee), line]))
  try {
    return employees
      .filter((employee) => employedDays(employee, period).daysEmployed > 0)
      .map((employee) => payLine({
        employee,
        period,
        settings,
        advances: advances.filter((a) => String(a.employee) === String(employee._id)),
        inputs: inputs.get(String(employee._id)),
      }))
  } catch (err) {
    throw new HttpError(400, err.message)
  }
}

async function draft(id) {
  const run = found(await PayrollRun.findById(id), "Payroll")
  if (run.status !== "draft") throw new HttpError(409, "Only a draft can be changed")
  return run
}

/** Saves only if nobody approved it in the meantime. */
async function saveDraft(run, lines, settings = run.settings) {
  const saved = await PayrollRun.findOneAndUpdate(
    { _id: run._id, status: "draft", updatedAt: run.updatedAt },
    { $set: { lines, settings, totals: payTotals(lines) } },
    { new: true, runValidators: true }
  )
  if (!saved) throw new HttpError(409, "Someone else just changed this payroll. Reload and try again.")
  return saved
}

/* ---- settings ---- */

router.get("/settings", handle(async (_req, res) => res.json(await currentSettings())))

router.put("/settings", canApprove, handle(async (req, res) => {
  const settings = pick(req.body, SETTINGS)
  const problem = settingsProblem(settings)
  if (problem) throw new HttpError(400, problem)
  await PayrollSettings.findByIdAndUpdate("settings", { $set: settings }, { upsert: true, runValidators: true })
  res.json(await currentSettings())
}))

/* ---- advances ---- */

router.get("/advances", handle(async (_req, res) => {
  res.json(await SalaryAdvance.find().sort({ date: -1, _id: -1 }).populate("employee", "name employeeNo").lean())
}))

router.post("/advances", handle(async (req, res) => {
  const fields = pick(req.body, ["employee", "date", "amount", "monthlyRepayment", "note"])
  if (!fields.employee) throw new HttpError(400, "Choose an employee")
  found(await Employee.exists({ _id: fields.employee }), "Employee")
  if (!fields.monthlyRepayment) fields.monthlyRepayment = fields.amount
  if (fields.monthlyRepayment > fields.amount) {
    throw new HttpError(400, "The monthly repayment is more than the advance")
  }
  res.status(201).json(await SalaryAdvance.create({ ...fields, createdBy: req.user.name }))
}))

router.delete("/advances/:id", handle(async (req, res) => {
  const deleted = await SalaryAdvance.findOneAndDelete({ _id: req.params.id, repaid: 0 })
  if (!deleted) throw new HttpError(409, "Part of this advance has already been repaid")
  res.json({ message: "Advance deleted" })
}))

/* ---- monthly payrolls ---- */

router.get("/runs", handle(async (_req, res) => {
  res.json(await PayrollRun.find().select("-lines -settings").sort({ period: -1 }).lean())
}))

router.get("/runs/:id", handle(async (req, res) => {
  res.json(found(await PayrollRun.findById(req.params.id).lean(), "Payroll"))
}))

router.post("/runs", handle(async (req, res) => {
  const { period } = req.body
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new HttpError(400, "Choose a month")
  if (await PayrollRun.exists({ period })) throw new HttpError(409, "This month already has a payroll")
  const settings = await currentSettings()
  const lines = await buildLines({ period, settings })
  if (lines.length === 0) throw new HttpError(400, "Nobody was employed in this month")
  res.status(201).json(await PayrollRun.create({
    period, settings, lines, totals: payTotals(lines), createdBy: req.user.name,
  }))
}))

router.post("/runs/:id/refresh", handle(async (req, res) => {
  const run = await draft(req.params.id)
  const settings = await currentSettings()
  const lines = await buildLines({ period: run.period, settings, previous: run.lines })
  if (lines.length === 0) throw new HttpError(400, "Nobody was employed in this month")
  res.json(await saveDraft(run, lines, settings))
}))

router.patch("/runs/:id/lines/:employee", handle(async (req, res) => {
  const inputs = pick(req.body, ["unpaidDays", "overtime", "bonus", "otherDeduction", "advanceOverride", "note"])
  for (const [key, value] of Object.entries(inputs)) {
    if (key === "note" ? typeof value !== "string" : !(value === null && key === "advanceOverride")
      && !(Number.isFinite(value) && value >= 0)) {
      throw new HttpError(400, "Amounts must be zero or more")
    }
  }
  if (inputs.unpaidDays > 31) throw new HttpError(400, "Unpaid days can't be more than 31")

  const run = await draft(req.params.id)
  const line = found(run.lines.find((l) => String(l.employee) === req.params.employee), "Employee")
  const [employee, advances] = await Promise.all([
    Employee.findById(req.params.employee).populate("department", "name").lean(),
    SalaryAdvance.find({ employee: req.params.employee, $expr: { $lt: ["$repaid", "$amount"] } })
      .sort({ date: 1, _id: 1 }).lean(),
  ])
  let updated
  try {
    updated = payLine({
      employee: found(employee, "Employee"),
      period: run.period,
      settings: run.settings,
      advances,
      inputs: { ...line.toObject(), ...inputs },
    })
  } catch (err) {
    throw new HttpError(err.status ?? 400, err.message)
  }
  res.json(await saveDraft(run, run.lines.map((l) => (l === line ? updated : l.toObject()))))
}))

/** Marks each advance as repaid by what this payroll takes, or none of them. */
async function takeAdvances(run) {
  const done = []
  for (const { id, amount } of run.lines.flatMap((line) => line.advances)) {
    const result = await SalaryAdvance.updateOne(
      { _id: id, $expr: { $lte: [{ $add: ["$repaid", amount] }, { $add: ["$amount", 0.001] }] } },
      [{ $set: { repaid: { $round: [{ $add: ["$repaid", amount] }, 2] } } }]
    )
    if (!result.matchedCount) {
      await returnAdvances(done)
      return false
    }
    done.push({ id, amount })
  }
  return true
}

async function returnAdvances(items) {
  for (const { id, amount } of items) {
    await SalaryAdvance.updateOne({ _id: id }, [
      { $set: { repaid: { $max: [0, { $round: [{ $subtract: ["$repaid", amount] }, 2] }] } } },
    ])
  }
}

router.post("/runs/:id/approve", canApprove, handle(async (req, res) => {
  const { id } = req.params
  // The version the person looked at, not one changed since
  const run = await PayrollRun.findOneAndUpdate(
    { _id: id, status: "draft", updatedAt: new Date(req.body.updatedAt ?? NaN) },
    { $set: { status: "approved", approvedBy: req.user.name, approvedAt: new Date() } },
    { new: true }
  ).catch(() => null)
  if (!run) throw new HttpError(409, "This payroll has changed. Reload and check it again.")
  let taken = false
  try {
    taken = await takeAdvances(run)
  } finally {
    if (!taken) {
      await PayrollRun.updateOne({ _id: id }, { $set: { status: "draft" }, $unset: { approvedBy: 1, approvedAt: 1 } })
    }
  }
  if (!taken) throw new HttpError(409, "An advance has changed. Recalculate the payroll, then approve it.")
  res.json(run)
}))

router.post("/runs/:id/reopen", canApprove, handle(async (req, res) => {
  const run = await PayrollRun.findOneAndUpdate(
    { _id: req.params.id, status: "approved" },
    { $set: { status: "draft" }, $unset: { approvedBy: 1, approvedAt: 1 } },
    { new: true }
  )
  if (!run) throw new HttpError(409, "Only an approved, unpaid payroll can be reopened")
  await returnAdvances(run.lines.flatMap((line) => line.advances))
  res.json(run)
}))

router.post("/runs/:id/pay", canApprove, handle(async (req, res) => {
  const { paidOn } = req.body
  if (!DATE.test(paidOn)) throw new HttpError(400, "Enter the payment date")
  const run = await PayrollRun.findOneAndUpdate(
    { _id: req.params.id, status: "approved" },
    { $set: { status: "paid", paidOn, paidBy: req.user.name } },
    { new: true }
  )
  if (!run) throw new HttpError(409, "Approve the payroll before marking it paid")
  res.json(run)
}))

router.delete("/runs/:id", handle(async (req, res) => {
  const deleted = await PayrollRun.findOneAndDelete({ _id: req.params.id, status: "draft" })
  if (!deleted) throw new HttpError(409, "Only a draft can be deleted")
  res.json({ message: "Payroll deleted" })
}))

export default router
