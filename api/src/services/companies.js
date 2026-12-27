import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Company from "../models/Company.js";
import User from "../models/User.js";
import { DEMO_MODE } from "../demo/config.js";
import { runInCompany } from "../tenancy/context.js";
import { companyConnection, prepareCompanyDatabase } from "../tenancy/model.js";

export const normalizeCode = (code) => (typeof code === "string" ? code.trim().toUpperCase() : "");

export const publicCompany = (company) => ({ code: company.code, name: company.name });

/** The data from before there were companies becomes the first company. */
export async function ensureMainCompany() {
  await Company.init();
  return Company.findOneAndUpdate(
    { isMain: true },
    {
      $setOnInsert: {
        name: DEMO_MODE ? "Leather Co." : "Sina Leather",
        code: DEMO_MODE ? "DEMO" : "SINA",
        isActive: true,
      },
    },
    { new: true, upsert: true, runValidators: true }
  );
}

export async function findActiveCompany(code) {
  const normalized = normalizeCode(code);
  if (!normalized) return null;
  return Company.findOne({ code: normalized, isActive: true }).lean();
}

/** Creates a company with its own database and its first admin. */
export async function createCompany({ name, code, admin }) {
  const id = new mongoose.Types.ObjectId();
  // Saving first claims the code; nobody can sign in until it is active
  const company = await Company.create({
    _id: id,
    name,
    code,
    dbName: `${mongoose.connection.name}_${id}`,
    isActive: false,
  });
  try {
    await prepareCompanyDatabase(company);
    const password = await bcrypt.hash(admin.password, 10);
    await runInCompany(company, () =>
      User.create({ name: admin.name, email: admin.email, password, role: "admin", is_active: true })
    );
    company.isActive = true;
    return await company.save();
  } catch (err) {
    await companyConnection(company).dropDatabase();
    await Company.deleteOne({ _id: id });
    throw err;
  }
}

/** Runs a background job for every company. One failing doesn't stop the rest. */
export async function forEachCompany(job) {
  for (const company of await Company.find().lean()) {
    try {
      await runInCompany(company, () => job(company));
    } catch (err) {
      console.error(`[companies] Job failed for ${company.code}:`, err.message);
    }
  }
}
