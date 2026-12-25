// Set VITE_DEMO_MODE=true at build time for the public demo deployment.
export const IS_DEMO = import.meta.env.VITE_DEMO_MODE === "true"

export const APP_NAME = IS_DEMO ? "Leather Co." : "Sina Leather"

if (IS_DEMO) document.title = "Leather Co. Inventory (Demo)"

export const DEMO_PASSWORD = "demo1234"

export const DEMO_ACCOUNTS = [
  {
    role: "Admin",
    identifier: "admin@demo.com",
    description: "Dashboard, reports, stores and users",
  },
  {
    role: "Stock",
    identifier: "stock@demo.com",
    description: "Products, central stock and transfers",
  },
  {
    role: "Sales",
    identifier: "sales.downtown@demo.com",
    description: "A store's shelf, sales and incoming stock",
  },
] as const
