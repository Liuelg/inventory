import { useState } from "react"
import { DeleteDialog } from "@/components/inventory"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { useSubCategories, useDeleteSubCategory } from "../hooks"
import type { SubCategory } from "../types"
import { Pencil, Trash2 } from "lucide-react"
import { t } from "@/lib/i18n"

interface SubCategoryTableProps {
  onEdit: (subCategory: SubCategory) => void
}

export function SubCategoryTable({ onEdit }: SubCategoryTableProps) {
  const { data: subCategories, isLoading, error, refetch } = useSubCategories()
  const remove = useDeleteSubCategory()
  const [deleting, setDeleting] = useState<SubCategory | null>(null)

  const columns: ColumnDef<SubCategory>[] = [
    {
      header: t("Name"),
      value: (sc) => sc.name,
      cell: (sc) => <span className="font-medium">{sc.name}</span>,
    },
    {
      header: t("Category"),
      value: (sc) => sc.category?.name,
      cell: (sc) => sc.category?.name ?? "–",
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={subCategories ?? []}
        columns={columns}
        actions={(sc) => [
          { label: t("Edit"), icon: Pencil, onSelect: () => onEdit(sc) },
          {
            label: t("Delete"),
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(sc),
          },
        ]}
        mobileRow={(sc) => ({
          title: sc.name,
          detail: sc.category?.name,
          onPress: () => onEdit(sc),
        })}
        rowName={(sc) => sc.name}
        keyExtractor={(sc) => sc._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        name="sub-categories"
        search={t("Search subcategories")}
        emptyMessage={t("No subcategories yet. Add the first one.")}
      />

      {deleting ? (
        <DeleteDialog
          title={t("Delete {0}?", deleting.name)}
          description={t(
            "The subcategory is deleted for good. This can't be undone."
          )}
          onConfirm={() => remove.mutate(deleting._id)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
