import { useState } from "react"
import { PageHeader } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { ProductGroupTable } from "../components/ProductGroupTable"
import { ProductGroupForm } from "../components/ProductGroupForm"
import type { ProductGroup } from "../types"

export function ProductGroupPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProductGroup | null>(null)

  function handleEdit(group: ProductGroup) {
    setEditing(group)
    setFormOpen(true)
  }

  function handleSuccess() {
    setFormOpen(false)
    setEditing(null)
  }

  return (
    <div className="page-grid gap-y-5">
      <PageHeader title="Product groups">
        <Button onClick={() => setFormOpen(true)}>
          <Plus data-icon="inline-start" />
          Add group
        </Button>
      </PageHeader>

      <ProductGroupTable onEdit={handleEdit} />

      <ProductGroupForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditing(null)
        }}
        editing={editing}
        onSuccess={handleSuccess}
      />
    </div>
  )
}
