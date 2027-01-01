import { useState } from "react"
import { DeleteDialog } from "@/components/inventory"
import { Skeleton } from "@/components/ui/skeleton"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { useCategories, useDeleteCategory } from "../hooks"
import { useSubCategoriesByCategory } from "@/features/sub-categories/hooks"
import type { Category } from "../types"
import { Pencil, Trash2 } from "lucide-react"
import { t } from "@/lib/i18n"

interface CategoryTableProps {
  onEdit: (category: Category) => void
}

function SubCategoryNames({ categoryId }: { categoryId: string }) {
  const { data: subCategories, isLoading } =
    useSubCategoriesByCategory(categoryId)
  if (isLoading) return <Skeleton className="h-4 w-40 max-w-full" />
  if (!subCategories?.length) return "–"
  return subCategories.map((sc) => sc.name).join(", ")
}

export function CategoryTable({ onEdit }: CategoryTableProps) {
  const { data: categories, isLoading, error, refetch } = useCategories()
  const remove = useDeleteCategory()
  const [deleting, setDeleting] = useState<Category | null>(null)

  const columns: ColumnDef<Category>[] = [
    {
      header: t("Name"),
      value: (c) => c.name,
      cell: (c) => <span className="font-medium">{c.name}</span>,
    },
    {
      header: t("Subcategories"),
      className: "whitespace-normal text-subtle-foreground",
      cell: (c) => <SubCategoryNames categoryId={c._id} />,
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={categories ?? []}
        columns={columns}
        actions={(c) => [
          { label: t("Edit"), icon: Pencil, onSelect: () => onEdit(c) },
          {
            label: t("Delete"),
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(c),
          },
        ]}
        mobileRow={(c) => ({
          title: c.name,
          detail: <SubCategoryNames categoryId={c._id} />,
          onPress: () => onEdit(c),
        })}
        rowName={(c) => c.name}
        keyExtractor={(c) => c._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        name="categories"
        search={t("Search categories")}
        emptyMessage={t("No categories yet. Add the first one.")}
      />

      {deleting ? (
        <DeleteDialog
          title={t("Delete {0}?", deleting.name)}
          description={t(
            "The category and all its subcategories are deleted for good. This can't be undone."
          )}
          onConfirm={() => remove.mutate(deleting._id)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
