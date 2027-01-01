import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { QueryClientProvider } from "@tanstack/react-query"

import "./index.css"
import App from "./App.tsx"
import { NoticeArea } from "@/components/notice.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { TooltipProvider } from "@/components/ui/tooltip.tsx"
import { setupNative } from "@/lib/native.ts"
import { setupPress } from "@/lib/press.ts"
import { queryClient } from "@/lib/query-client.ts"

setupNative()
setupPress()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark" storageKey="sina-theme">
        <TooltipProvider>
          <App />
          <NoticeArea />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>
)
