import { useState, useEffect } from "react"
import { ErrorText, Field, SelectField } from "@/components/erp"
import { FormButtons } from "@/components/inventory"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useCategories } from "@/features/categories/hooks"
import { useCreateSubCategory, useUpdateSubCategory } from "../hooks"
import type { SubCategory } from "../types"
import { t } from "@/lib/i18n"

interface SubCategoryFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: SubCategory | null
  onSuccess?: () => void
}

export function SubCategoryForm({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: SubCategoryFormProps) {
  const [name, setName] = useState("")
  const [categoryId, setCategoryId] = useState<string>("")
  const { data: categories } = useCategories()
  const create = useCreateSubCategory()
  const update = useUpdateSubCategory()
  const error = create.error ?? update.error
  const { reset: resetCreate } = create
  const { reset: resetUpdate } = update

  useEffect(() => {
    setName(editing?.name ?? "")
    setCategoryId(editing ? editing.categoryId : "")
    resetCreate()
    resetUpdate()
  }, [editing, open, resetCreate, resetUpdate])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !categoryId) return
    if (editing) {
      update.mutate(
        { id: editing._id, name: name.trim(), categoryId: categoryId },
        { onSuccess: () => onSuccess?.() }
      )
    } else {
      create.mutate(
        { name: name.trim(), categoryId: categoryId },
        { onSuccess: () => onSuccess?.() }
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit subcategory") : t("Add subcategory")}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field
            label={t("Name")}
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <SelectField
            label={t("Category")}
            placeholder={t("Choose a category")}
            value={categoryId}
            onChange={setCategoryId}
            options={(categories ?? []).map((c) => ({
              value: c._id,
              label: c.name,
            }))}
          />
          <ErrorText>{error?.message}</ErrorText>
          <FormButtons
            submitLabel={editing ? t("Save") : t("Add subcategory")}
            pending={create.isPending || update.isPending}
            onCancel={() => onOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
