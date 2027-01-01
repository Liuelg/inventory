import { useState, useEffect } from "react"
import { ErrorText, Field } from "@/components/erp"
import { FormButtons } from "@/components/inventory"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useCreateCategory, useUpdateCategory } from "../hooks"
import type { Category } from "../types"
import { t } from "@/lib/i18n"

interface CategoryFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: Category | null
  onSuccess?: () => void
}

export function CategoryForm({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: CategoryFormProps) {
  const [name, setName] = useState("")
  const create = useCreateCategory()
  const update = useUpdateCategory()
  const error = create.error ?? update.error
  const { reset: resetCreate } = create
  const { reset: resetUpdate } = update

  useEffect(() => {
    setName(editing?.name ?? "")
    resetCreate()
    resetUpdate()
  }, [editing, open, resetCreate, resetUpdate])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    if (editing) {
      update.mutate(
        { id: editing._id, name: name.trim() },
        { onSuccess: () => onSuccess?.() }
      )
    } else {
      create.mutate(name.trim(), { onSuccess: () => onSuccess?.() })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit category") : t("Add category")}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field
            label={t("Name")}
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <ErrorText>{error?.message}</ErrorText>
          <FormButtons
            submitLabel={editing ? t("Save") : t("Add category")}
            pending={create.isPending || update.isPending}
            onCancel={() => onOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
