import { useState } from "react"
import { StockoutTable } from "../components/StockoutTable"
import { StockoutForm } from "../components/StockoutForm"
import { PageHeader } from "@/components/erp"
import { Button } from "@/components/ui/button.tsx"
import { Plus } from "lucide-react"
import type { Stockout } from "../types"
import { t } from "@/lib/i18n"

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
    <div className="page-grid page-fill grid-rows-[auto_minmax(18rem,1fr)] gap-y-5">
      <PageHeader
        title={t("Stockouts")}
        description={t(
          "Stock sent to stores and whether each store accepted it"
        )}
      >
        <Button onClick={openAdd}>
          <Plus data-icon="inline-start" />
          {t("Add stockout")}
        </Button>
      </PageHeader>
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
