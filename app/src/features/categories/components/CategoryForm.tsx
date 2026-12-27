import { useState, useEffect } from "react"
import { FormActions } from "@/components/ui/form-actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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

  useEffect(() => {
    setName(editing?.name ?? "")
  }, [editing, open])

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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit category") : t("Add category")}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? t("Change the name")
              : t("Groups products in the catalog")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            aria-label={t("Category name")}
            placeholder={t("Category name")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <FormActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("Cancel")}
            </Button>
            <Button
              type="submit"
              disabled={create.isPending || update.isPending}
            >
              {editing ? t("Save changes") : t("Add category")}
            </Button>
          </FormActions>
        </form>
      </DialogContent>
    </Dialog>
  )
}
