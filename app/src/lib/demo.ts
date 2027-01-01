import { isNative } from "@/lib/native"

// Set VITE_DEMO_MODE=true at build time for the public demo deployment.
export const IS_DEMO = import.meta.env.VITE_DEMO_MODE === "true"

// Shown until we know which company is signing in
// The phone app is called IMS; the website keeps its own name
export const APP_NAME = IS_DEMO
  ? "Leather Co. Inventory"
  : isNative
    ? "IMS"
    : "Sina Inventory"

// The demo has one company, so it skips the company step
export const DEMO_COMPANY = { code: "DEMO", name: "Leather Co." }

if (IS_DEMO) document.title = "Leather Co. Inventory (Demo)"

export const DEMO_PASSWORD = "demo1234"

/** The first one sees every module, so it is offered first */
export const DEMO_ACCOUNTS = [
  { role: "Admin", identifier: "admin@demo.com" },
  { role: "Stock", identifier: "stock@demo.com" },
  { role: "Sales", identifier: "sales.downtown@demo.com" },
  { role: "HR", identifier: "hr@demo.com" },
  { role: "Finance", identifier: "finance@demo.com" },
] as const
