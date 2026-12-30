import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"
import { DATE } from "./Employee.js"

const amount = { type: Number, default: 0 }

/*
 * One month's payroll. Lines copy the employee's details, so an old payslip
 * still shows what was true then.
 */
const payrollRunSchema = new Schema({
  period: { type: String, required: true, unique: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
  status: { type: String, enum: ["draft", "approved", "paid"], default: "draft" },
  settings: { type: Schema.Types.Mixed, required: true },
  lines: [{
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    employeeNo: String,
    name: String,
    department: String,
    position: String,
    tin: String,
    pensionNo: String,
    bankName: String,
    bankAccount: String,
    monthlySalary: amount,
    daysEmployed: Number,
    daysInMonth: Number,

    // Typed in for this month
    unpaidDays: amount,
    overtime: amount,
    bonus: amount,
    otherDeduction: amount,
    // null: take back what the advances say
    advanceOverride: { type: Number, default: null },
    note: String,

    // Worked out by services/payroll.js
    basic: amount,
    taxableAllowances: amount,
    otherAllowances: amount,
    gross: amount,
    taxable: amount,
    tax: amount,
    employeePension: amount,
    employerPension: amount,
    advance: amount,
    advances: [{ _id: false, id: Schema.Types.ObjectId, amount: Number }],
    net: amount,
  }],
  totals: { type: Schema.Types.Mixed, default: {} },
  createdBy: String,
  approvedBy: String,
  approvedAt: Date,
  paidBy: String,
  paidOn: { type: String, match: DATE },
}, { timestamps: true })

export default companyModel("PayrollRun", payrollRunSchema)
