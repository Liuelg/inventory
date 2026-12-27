import { useState } from "react"
import { PageHeader } from "@/components/PageHeader"
import { StockoutTable } from "../components/StockoutTable"
import { StockoutForm } from "../components/StockoutForm"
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
    <div className="page-fill w-full gap-4">
      <PageHeader
        title="Stockouts"
        description="Stock sent to stores and whether each store accepted it"
        action={{ label: "New stockout", onClick: openAdd }}
      />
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
