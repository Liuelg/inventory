import type { CapacitorConfig } from "@capacitor/cli"

const config: CapacitorConfig = {
  // Keep this: a different id would install as a second app, not an update
  appId: "com.sinainventory.app",
  appName: "IMS",
  // Separate from dist/, which holds the website build
  webDir: "dist-mobile",
  backgroundColor: "#161615",
}

export default config
