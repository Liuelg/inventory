import { useState } from "react"
import { PageHeader } from "@/components/PageHeader"
import { StoreTable } from "../components/StoreTable"
import { StoreForm } from "../components/StoreForm"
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
    <div className="flex w-full flex-col gap-4">
      <PageHeader
        title={t("Stores")}
        description={t("Store locations and managers")}
        action={{ label: t("Add store"), onClick: openAdd }}
      />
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
