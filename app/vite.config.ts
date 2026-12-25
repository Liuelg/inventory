import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), demoBranding()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
