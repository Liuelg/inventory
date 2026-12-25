import process from "node:process";

// Demo mode turns this deployment into a public showcase: sample data only,
// external integrations off, and account-locking actions blocked.
export const DEMO_MODE = process.env.DEMO_MODE === "true";

export const DEMO_PASSWORD = "demo1234";

// When to wipe and re-seed the demo database (server local time). Default: 03:00 daily.
export const DEMO_RESET_CRON = process.env.DEMO_RESET_CRON || "0 3 * * *";
