import { Schema, model } from "mongoose";

export const COMPANY_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,19}$/;

// Stored once, in the main database. Everything else belongs to one company.
const companySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    // What staff type before they sign in
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: [COMPANY_CODE_PATTERN, "Use 2 to 20 letters, numbers or dashes for the code"],
    },
    // The company that was here first and uses the main database
    isMain: { type: Boolean, default: false },
    dbName: { type: String, unique: true, sparse: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default model("Company", companySchema);
