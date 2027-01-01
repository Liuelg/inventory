import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"

// Calendar dates are kept as "YYYY-MM-DD" text: they have no time zone
export const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const date = { type: String, match: [DATE, "{PATH} is not a valid date"] }

const employeeSchema = new Schema({
  employeeNo: { type: String, required: true, trim: true, unique: true },
  name: { type: String, required: true, trim: true },
  gender: { type: String, enum: ["male", "female"] },
  phone: { type: String, trim: true },
  email: { type: String, trim: true },
  address: { type: String, trim: true },
  emergencyContact: { type: String, trim: true },

  department: { type: Schema.Types.ObjectId, ref: "Department" },
  position: { type: String, trim: true },
  contractType: {
    type: String,
    enum: ["permanent", "fixed_term", "part_time", "probation"],
    default: "permanent",
  },
  startDate: { ...date, required: true },
  contractEnd: date,
  status: { type: String, enum: ["active", "left"], default: "active" },
  endDate: date,
  // What their account may use, and the store of a salesperson. None: no account
  role: { type: String, enum: ["sales", "stock", "hr", "finance"] },
  store: { type: Schema.Types.ObjectId, ref: "Store" },

  // Birr per month
  baseSalary: { type: Number, required: true, min: 0 },
  allowances: [{
    _id: false,
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    taxable: { type: Boolean, default: true },
  }],
  hasPension: { type: Boolean, default: true },
  tin: { type: String, trim: true },
  pensionNo: { type: String, trim: true },
  bankName: { type: String, trim: true },
  bankAccount: { type: String, trim: true },

  records: [{
    date: { ...date, required: true },
    type: {
      type: String,
      enum: ["promotion", "salary_change", "leave", "training", "warning", "note"],
      required: true,
    },
    note: { type: String, required: true, trim: true },
    createdBy: { type: String },
  }],
}, { timestamps: true })

employeeSchema.index({ status: 1, name: 1 })

export default companyModel("Employee", employeeSchema)
