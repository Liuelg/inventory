import { useState } from "react"
import { StockoutTable } from "../components/StockoutTable"
import { StockoutForm } from "../components/StockoutForm"
import { Button } from "@/components/ui/button.tsx"
import { Plus } from "lucide-react"
import type { Stockout } from "../types"

export function StockoutPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Stockout | null>(null)

  const openAdd = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (stockout: Stockout) => {
    setEditing(stockout)
    setFormOpen(true)
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex w-full flex-col sm:flex-row items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-medium">Stockouts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Stock sent to stores and whether each store accepted it
          </p>
        </div>
        <Button onClick={openAdd} className="w-full sm:w-auto">
          <Plus data-icon="inline-start" />
          Add stockout
        </Button>
      </div>
      <StockoutTable onEdit={openEdit} />
      {formOpen ? (
        <StockoutForm
          key={editing?._id ?? "new-stockout"}
          open={formOpen}
          onOpenChange={setFormOpen}
          editing={editing}
          onSuccess={() => {
            setFormOpen(false)
            setEditing(null)
          }}
        />
      ) : null}
    </div>
  )
}
