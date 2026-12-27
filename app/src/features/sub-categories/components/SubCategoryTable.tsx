import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { useSubCategories, useDeleteSubCategory } from "../hooks"
import type { SubCategory } from "../types"
import { Pencil, Trash2 } from "lucide-react"
import { t } from "@/lib/i18n"

interface SubCategoryTableProps {
  onEdit: (subCategory: SubCategory) => void
}

export function SubCategoryTable({ onEdit }: SubCategoryTableProps) {
  const { data: subCategories, isLoading } = useSubCategories()
  const remove = useDeleteSubCategory()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const columns: ColumnDef<SubCategory>[] = [
    { header: t("Name"), cell: (sc) => sc.name },
    { header: t("Category"), cell: (sc) => sc.category?.name ?? "—" },
    {
      header: t("Actions"),
      className: "w-[120px] text-right",
      cell: (sc) => (
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => onEdit(sc)}>
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => setDeleteId(sc._id)}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={subCategories ?? []}
        columns={columns}
        keyExtractor={(sc) => sc._id}
        loading={isLoading}
        emptyMessage={t("No subcategories yet")}
        mobileRow={(sc) => ({
          name: sc.name,
          title: sc.name,
          detail: sc.category?.name,
          onPress: () => onEdit(sc),
          actions: [
            { label: t("Edit"), icon: Pencil, onSelect: () => onEdit(sc) },
            {
              label: t("Delete"),
              icon: Trash2,
              destructive: true,
              onSelect: () => setDeleteId(sc._id),
            },
          ],
        })}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete this subcategory?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("This will permanently delete this subcategory.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteId(null)}>
              {t("Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteId) remove.mutate(deleteId)
                setDeleteId(null)
              }}
            >
              {t("Delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
