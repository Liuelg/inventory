import "dotenv/config";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { DEMO_MODE } from "./src/demo/config.js";
import { seedDemoData } from "./src/demo/seed.js";
import Company from "./src/models/Company.js";
import { createCompany, normalizeCode } from "./src/services/companies.js";
import { runInCompany } from "./src/tenancy/context.js";
import { companyConnection } from "./src/tenancy/model.js";

// Adds one more company, filled with sample data, next to the real ones.
// It gets its own database and nothing that exists is changed or erased.
//   node create-demo-company.js "Demo Leather" DEMO
// Only on your own computer, a password can be chosen as a third argument.

const [name = "Demo Leather", codeArg = "DEMO", chosenPassword] = process.argv.slice(2);
const code = normalizeCode(codeArg);
const ADMIN_EMAIL = "admin@demo.com";
// Random, because this can run on a public server. No look-alike characters.
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";
const password = chosenPassword || Array.from({ length: 12 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join("");

let company = null;
try {
  if (DEMO_MODE) throw new Error("The public demo resets itself, this script is for the real server");
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set");
  await mongoose.connect(process.env.MONGO_URI);
  if (await Company.exists({ code })) {
    throw new Error(`A company with the code ${code} already exists, nothing was changed`);
  }

  company = await createCompany({ name, code, admin: { name: "Demo Admin", email: ADMIN_EMAIL, password } });
  const summary = await runInCompany(company, () => seedDemoData({ newCompany: true, password }));

  console.log(`Added ${company.name}:`, summary);
  console.log(`\n  Company code  ${company.code}`);
  console.log(`  Password      ${password}   (the same for all of these)`);
  console.log(`  Admin         ${ADMIN_EMAIL}`);
  console.log("  Stock         stock@demo.com");
  console.log("  HR            hr@demo.com");
  console.log("  Finance       finance@demo.com");
  console.log("  Sales         sales.downtown@demo.com, sales.mall@demo.com, sales.airport@demo.com");
  console.log("\nWrite the password down, it is not shown again.");
} catch (err) {
  console.error("Failed:", err.message);
  process.exitCode = 1;
  // Don't leave a half-filled company behind. Only ever the one created above.
  if (company && !company.isMain) {
    await companyConnection(company).dropDatabase();
    await Company.deleteOne({ _id: company._id });
    console.error(`${company.name} was removed again`);
  }
} finally {
  await mongoose.disconnect();
}
