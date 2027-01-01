import { useState } from "react"
import { StoreTable } from "../components/StoreTable"
import { StoreForm } from "../components/StoreForm"
import { PageHeader } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import type { Store } from "../types"
import { t } from "@/lib/i18n"

export function StorePage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Store | null>(null)

  const openAdd = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (store: Store) => {
    setEditing(store)
    setFormOpen(true)
  }

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Stores")}
        description={t("Where you sell, and who runs each store")}
      >
        <Button onClick={openAdd}>
          <Plus data-icon="inline-start" />
          {t("Add store")}
        </Button>
      </PageHeader>
      <StoreTable onEdit={openEdit} />
      {formOpen ? (
        <StoreForm
          key={editing?._id ?? "new-store"}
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
