import { useState } from "react"
import { StockTable } from "../components/StockTable"
import { StockForm } from "../components/StockForm"
import { PageHeader } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import type { Stock } from "../types"
import { t } from "@/lib/i18n"

export function StockPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Stock | null>(null)

  const openAdd = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (stock: Stock) => {
    setEditing(stock)
    setFormOpen(true)
  }

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Stock")}
        description={t("Products received from the workshop")}
      >
        <Button onClick={openAdd}>
          <Plus data-icon="inline-start" />
          {t("Add stock")}
        </Button>
      </PageHeader>
      <StockTable onEdit={openEdit} />
      {formOpen ? (
        <StockForm
          key={editing?._id ?? "new-stock"}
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
