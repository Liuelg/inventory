import "dotenv/config";
import process from "node:process";
import readline from "node:readline/promises";
import { Writable } from "node:stream";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import PlatformOwner from "./src/models/PlatformOwner.js";

// Creates the platform owner (the /owner page), or resets their password.
//   node create-owner.js you@example.com

const email = (process.argv[2] || "").trim().toLowerCase();
if (!email.includes("@")) {
  console.error("Usage: node create-owner.js <email>");
  process.exit(1);
}

// Don't show the password while it is typed
const hidden = new Writable({ write: (_chunk, _encoding, done) => done() });
const prompt = readline.createInterface({ input: process.stdin, output: hidden, terminal: true });
process.stdout.write("Password (at least 10 characters, not shown while typing): ");
const password = await prompt.question("");
prompt.close();
process.stdout.write("\n");

if (password.length < 10) {
  console.error("The password needs at least 10 characters. Nothing was changed.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/inventory_db");
  const existing = await PlatformOwner.findOne({ email });
  const owner = existing ?? new PlatformOwner({ email });
  owner.password = await bcrypt.hash(password, 10);
  await owner.save();
  console.log(existing ? `Password updated for ${email}` : `Owner ${email} created`);
} catch (err) {
  console.error("Failed:", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
