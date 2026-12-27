import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"

// The public demo build (VITE_DEMO_MODE=true) must not show the company's
// name or logo, including in the page title and link previews.
function demoBranding(): Plugin {
  return {
    name: "demo-branding",
    transformIndexHtml(html) {
      if (process.env.VITE_DEMO_MODE !== "true") return html
      return html
        .replace(/<title>.*<\/title>/, "<title>Leather Co. Inventory (Demo)</title>")
        .replace('href="/sina.svg"', 'href="/demo.svg"')
    },
  }
}

// The phone app is not served by the API's server, so without a full address
// every request would go nowhere.
function mobileApiCheck(): Plugin {
  return {
    name: "mobile-api-check",
    config(_config, { mode }) {
      if (mode !== "mobile") return
      if (!loadEnv(mode, __dirname).VITE_API_URL?.startsWith("http")) {
        throw new Error(
          "Copy .env.mobile.example to .env.mobile and set VITE_API_URL."
        )
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), demoBranding(), mobileApiCheck()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
