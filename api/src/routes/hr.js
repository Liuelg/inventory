import { Router } from "express"
import Department from "../models/Department.js"
import Employee from "../models/Employee.js"
import EmployeeDocument from "../models/EmployeeDocument.js"
import PayrollRun from "../models/PayrollRun.js"
import SalaryAdvance from "../models/SalaryAdvance.js"
import Store from "../models/Stores.js"
import User from "../models/User.js"
import { requireRole } from "../middleware/auth.js"
import { uploadDocument } from "../middleware/upload.js"
import { documentName, documentType, MAX_DOCUMENTS, sendDocument } from "../services/documents.js"
import { prepareAccountUpdate } from "../services/accounts.js"
import { found, handle, HttpError, pick } from "./helpers.js"

const router = Router()

// Finance only reads: payroll needs the employees
router.use((req, res, next) =>
  requireRole("admin", "hr", ...(req.method === "GET" ? ["finance"] : []))(req, res, next)
)

const FIELDS = [
  "employeeNo", "name", "gender", "phone", "email", "address", "emergencyContact",
  "department", "position", "contractType", "startDate", "contractEnd", "status", "endDate",
  "role", "store",
  "baseSalary", "allowances", "hasPension", "tin", "pensionNo", "bankName", "bankAccount",
]
const OPTIONAL = ["gender", "department", "contractEnd", "endDate", "role", "store"]

function employeeFields(body) {
  const fields = pick(body, FIELDS)
  // An emptied field comes as "", which isn't a valid date, id or choice
  for (const key of OPTIONAL) if (fields[key] === "" || fields[key] === null) fields[key] = undefined
  return fields
}

function checkRole(employee) {
  if (employee.role !== "sales") employee.store = undefined
  else if (!employee.store) throw new HttpError(400, "Choose the store of this salesperson")
}

function checkDates(employee) {
  if (employee.status === "left" && !employee.endDate) {
    throw new HttpError(400, "Enter the last working day")
  }
  if (employee.status === "active") employee.endDate = undefined
  for (const [key, label] of [["endDate", "The last working day"], ["contractEnd", "The contract end"]]) {
    if (employee[key] && employee[key] < employee.startDate) {
      throw new HttpError(400, `${label} is before the start date`)
    }
  }
}

async function nextEmployeeNo() {
  const numbers = await Employee.find({ employeeNo: /^EMP-\d+$/ }).select("employeeNo").lean()
  const highest = Math.max(0, ...numbers.map((e) => Number(e.employeeNo.slice(4))))
  return `EMP-${String(highest + 1).padStart(3, "0")}`
}

// Only the names, to say where a salesperson works
router.get("/stores", handle(async (_req, res) => {
  res.json(await Store.find().select("name").sort({ name: 1 }).lean())
}))

router.get("/employees", handle(async (_req, res) => {
  res.json(await Employee.find().select("-records").sort({ name: 1 })
    .populate("department", "name").populate("store", "name").lean())
}))

router.get("/employees/:id", handle(async (req, res) => {
  const employee = found(await Employee.findById(req.params.id)
    .populate("department", "name").populate("store", "name").lean(), "Employee")
  res.json({ ...employee, hasAccount: !!(await User.exists({ employee: employee._id })) })
}))

router.post("/employees", handle(async (req, res) => {
  const employee = new Employee(employeeFields(req.body))
  if (!employee.employeeNo) employee.employeeNo = await nextEmployeeNo()
  checkDates(employee)
  checkRole(employee)
  await employee.save()
  res.status(201).json(employee)
}))

router.patch("/employees/:id", handle(async (req, res) => {
  const employee = found(await Employee.findById(req.params.id), "Employee")
  employee.set(employeeFields(req.body))
  checkDates(employee)
  checkRole(employee)
  const updateAccount = await prepareAccountUpdate(employee, req.user)
  await employee.save()
  await updateAccount()
  res.json(employee)
}))

router.delete("/employees/:id", handle(async (req, res) => {
  const { id } = req.params
  if (await PayrollRun.exists({ "lines.employee": id }) || await SalaryAdvance.exists({ employee: id })) {
    throw new HttpError(409, "This employee has payroll history. Mark them as left instead.")
  }
  if (await User.exists({ employee: id })) {
    throw new HttpError(409, "This employee has an account. An admin has to delete it first.")
  }
  found(await Employee.findByIdAndDelete(id), "Employee")
  await EmployeeDocument.deleteMany({ employee: id })
  res.json({ message: "Employee deleted" })
}))

router.post("/employees/:id/records", handle(async (req, res) => {
  const employee = found(await Employee.findById(req.params.id), "Employee")
  employee.records.push({ ...pick(req.body, ["date", "type", "note"]), createdBy: req.user.name })
  await employee.save()
  res.status(201).json(employee)
}))

router.delete("/employees/:id/records/:recordId", handle(async (req, res) => {
  const employee = found(await Employee.findById(req.params.id), "Employee")
  found(employee.records.id(req.params.recordId), "Record").deleteOne()
  await employee.save()
  res.json(employee)
}))

// Contracts are for HR only; Finance has no need to read them
router.use("/employees/:id/documents", requireRole("admin", "hr"))

router.get("/employees/:id/documents", handle(async (req, res) => {
  res.json(await EmployeeDocument.find({ employee: req.params.id }).sort({ createdAt: -1 }).lean())
}))

router.post("/employees/:id/documents", uploadDocument, handle(async (req, res) => {
  const employee = req.params.id
  found(await Employee.exists({ _id: employee }), "Employee")
  if (!req.file?.size) throw new HttpError(400, "Choose a file that isn't empty")
  const name = documentName(req.file.originalname)
  const type = documentType(name, req.file.buffer)
  if (!type) throw new HttpError(400, "Use a PDF, a Word document, or a JPG or PNG picture")
  if (await EmployeeDocument.countDocuments({ employee }) >= MAX_DOCUMENTS) {
    throw new HttpError(409, `An employee can have ${MAX_DOCUMENTS} documents. Delete an old one first.`)
  }
  const { _id } = await EmployeeDocument.create({
    employee, name, type, size: req.file.size, data: req.file.buffer, uploadedBy: req.user.name,
  })
  res.status(201).json({ _id, name })
}))

router.get("/employees/:id/documents/:documentId", handle(async (req, res) => {
  const document = found(await EmployeeDocument.findOne({
    _id: req.params.documentId, employee: req.params.id,
  }).select("+data"), "Document")
  sendDocument(res, document)
}))

router.delete("/employees/:id/documents/:documentId", handle(async (req, res) => {
  found(await EmployeeDocument.findOneAndDelete({
    _id: req.params.documentId, employee: req.params.id,
  }), "Document")
  res.json({ message: "Document deleted" })
}))

router.get("/departments", handle(async (_req, res) => {
  const [departments, counts] = await Promise.all([
    Department.find().sort({ name: 1 }).lean(),
    Employee.aggregate([
      { $match: { status: "active" } },
      { $group: { _id: "$department", employees: { $sum: 1 } } },
    ]),
  ])
  const byId = new Map(counts.map((c) => [String(c._id), c.employees]))
  res.json(departments.map((d) => ({ ...d, employees: byId.get(String(d._id)) ?? 0 })))
}))

router.post("/departments", handle(async (req, res) => {
  res.status(201).json(await Department.create(pick(req.body, ["name"])))
}))

router.patch("/departments/:id", handle(async (req, res) => {
  const department = found(await Department.findById(req.params.id), "Department")
  department.set(pick(req.body, ["name"]))
  res.json(await department.save())
}))

router.delete("/departments/:id", handle(async (req, res) => {
  if (await Employee.exists({ department: req.params.id })) {
    throw new HttpError(409, "Move its employees to another department first")
  }
  found(await Department.findByIdAndDelete(req.params.id), "Department")
  res.json({ message: "Department deleted" })
}))

export default router
