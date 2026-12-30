import cron from "node-cron";
import { DEMO_MODE, DEMO_RESET_CRON } from "./config.js";
import { MAIN_COMPANY, runInCompany } from "../tenancy/context.js";
import { isDatabaseEmpty, seedDemoData } from "./seed.js";

const DISABLED = { message: "This action is disabled in the demo." };

/**
 * Blocks requests that would lock other visitors out of the demo or reach
 * external systems. Everything else (sales, stock, products...) stays usable
 * and is wiped by the scheduled reset.
 */
export function demoGuard(req, res, next) {
  const path = req.path;
  const method = req.method;

  // Shared demo accounts: no password changes, no editing/deleting users
  if (path === "/api/auth/change-password") return res.status(403).json(DISABLED);
  if (path.startsWith("/api/users/") && method !== "GET") {
    return res.status(403).json(DISABLED);
  }

  // One shared company: nobody manages companies here
  if (path.startsWith("/api/platform")) return res.status(403).json(DISABLED);

  // Anyone can sign in to the demo: no files from strangers
  if (method === "POST" && /^\/api\/hr\/employees\/[^/]+\/documents/i.test(path)) {
    return res.status(403).json(DISABLED);
  }

  // Fiscal printer (PEDS) integration is off in the demo
  if (path.startsWith("/api/peds")) return res.status(403).json(DISABLED);
  if (path.startsWith("/api/stores") && req.body && typeof req.body === "object") {
    for (const key of Object.keys(req.body)) {
      if (key.startsWith("peds")) delete req.body[key];
    }
  }

  next();
}

async function resetDemo(reason) {
  try {
    const summary = await runInCompany(MAIN_COMPANY, seedDemoData);
    console.log(`[demo] Database ${reason}:`, summary);
  } catch (err) {
    console.error(`[demo] Reset failed:`, err);
  }
}

/** Call once MongoDB is connected. */
export async function startDemoMode() {
  if (!DEMO_MODE) return;

  if (await runInCompany(MAIN_COMPANY, isDatabaseEmpty)) {
    await resetDemo("was empty, seeded with sample data");
  }

  cron.schedule(DEMO_RESET_CRON, () => resetDemo("reset on schedule"));
  console.log(`[demo] Demo mode on. Data resets on cron "${DEMO_RESET_CRON}".`);
}
