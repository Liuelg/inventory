import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"

/*
 * Contracts and other papers of an employee. The file is kept in the company's
 * database, never in uploads/: that folder is public to anyone with the link.
 */
const employeeDocumentSchema = new Schema({
  employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 200 },
  type: { type: String, required: true },
  size: { type: Number, required: true },
  // Left out of every query that doesn't ask for it
  data: { type: Buffer, required: true, select: false },
  uploadedBy: { type: String },
}, { timestamps: true })

export default companyModel("EmployeeDocument", employeeDocumentSchema)
