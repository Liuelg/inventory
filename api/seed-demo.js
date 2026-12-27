import "dotenv/config";
import mongoose from "mongoose";
import { DEMO_MODE, DEMO_PASSWORD } from "./src/demo/config.js";
import { seedDemoData } from "./src/demo/seed.js";
import { ensureMainCompany } from "./src/services/companies.js";
import { MAIN_COMPANY, runInCompany } from "./src/tenancy/context.js";

// Wipes the database at MONGO_URI and fills it with sample data.
// Refuses to run unless DEMO_MODE=true, so it can't touch the real database by accident.

if (!DEMO_MODE) {
  console.error("Refusing to run: this script ERASES the database. Set DEMO_MODE=true to confirm it is the demo database.");
  process.exit(1);
}

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error("MONGO_URI is not set.");
  process.exit(1);
}

try {
  await mongoose.connect(MONGO_URI);
  console.log(`Seeding demo data into ${mongoose.connection.name}...`);
  await ensureMainCompany();
  const summary = await runInCompany(MAIN_COMPANY, seedDemoData);
  console.log("Done:", summary);
  console.log(`\nDemo logins (password: ${DEMO_PASSWORD}):`);
  console.log("  admin@demo.com, stock@demo.com, sales.downtown@demo.com, sales.mall@demo.com, sales.airport@demo.com");
} catch (err) {
  console.error("Seeding failed:", err);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
