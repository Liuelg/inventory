import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button.tsx"

export function NotFound() {
  return (
    <main className="page-grid min-h-[50vh] content-center justify-items-center gap-y-4 py-6">
      <h1 className="text-2xl font-medium tracking-tight">Page not found</h1>
      <Button asChild variant="outline">
        <Link to="/">Back to home</Link>
      </Button>
    </main>
  )
}
