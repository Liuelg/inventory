import { Schema } from "mongoose"
import { companyModel } from "../tenancy/model.js"

const departmentSchema = new Schema({
  name: { type: String, required: true, trim: true, unique: true },
}, { timestamps: true })

export default companyModel("Department", departmentSchema)
