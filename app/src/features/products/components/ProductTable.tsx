import { useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { DeleteDialog } from "@/components/inventory"
import { ProductImageCell } from "@/components/ProductImageCell"
import { Pencil, Trash2 } from "lucide-react"
import { useAuthSession } from "@/hooks/use-auth-session"
import { useDeleteProduct } from "../hooks"
import type { Product } from "../types"
import { t } from "@/lib/i18n"

interface ProductTableProps {
  products: Product[]
  isLoading?: boolean
  error?: Error | null
  onRetry?: () => unknown
  /** The filters above the table */
  filterKey: string
  isFiltered: boolean
  onEdit: (product: Product) => void
}

export function ProductTable({
  products,
  isLoading,
  error,
  onRetry,
  filterKey,
  isFiltered,
  onEdit,
}: ProductTableProps) {
  const { data: session } = useAuthSession()
  const isAdmin = session?.role === "admin"
  const remove = useDeleteProduct()
  const [deleting, setDeleting] = useState<Product | null>(null)

  const columns: ColumnDef<Product>[] = [
    {
      header: t("Product"),
      value: (product) => product.name,
      cell: (product) => (
        <span className="flex items-center gap-3">
          <ProductImageCell
            image={product.image}
            altName={product.name || t("Product image")}
          />
          <span className="font-medium">{product.name || "–"}</span>
        </span>
      ),
    },
    {
      header: t("Code"),
      value: (product) => product.code,
      cell: (product) => product.code || "–",
      className: "whitespace-nowrap",
    },
    {
      header: t("Category"),
      value: (product) =>
        typeof product.category === "string"
          ? product.category
          : product.category?.name,
      cell: (product) =>
        typeof product.category === "string"
          ? product.category || "–"
          : product.category?.name || "–",
    },
    {
      header: t("Subcategory"),
      value: (product) =>
        typeof product.subCategory === "string"
          ? product.subCategory
          : product.subCategory?.name,
      cell: (product) =>
        typeof product.subCategory === "string"
          ? product.subCategory || "–"
          : product.subCategory?.name || "–",
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={products}
        columns={columns}
        actions={(product) => [
          { label: t("Edit"), icon: Pencil, onSelect: () => onEdit(product) },
          ...(isAdmin
            ? [
                {
                  label: t("Delete"),
                  icon: Trash2,
                  destructive: true,
                  onSelect: () => setDeleting(product),
                },
              ]
            : []),
        ]}
        mobileRow={(product) => ({
          media: (
            <ProductImageCell image={product.image} altName={product.name} />
          ),
          title: product.name || "–",
          detail: [
            product.code,
            ...[product.category, product.subCategory].map((c) =>
              typeof c === "object" ? c?.name : undefined
            ),
          ]
            .filter(Boolean)
            .join(" · "),
          onPress: () => onEdit(product),
        })}
        rowName={(product) => product.name}
        keyExtractor={(product) => product._id}
        loading={isLoading}
        error={error}
        onRetry={onRetry}
        filterKey={filterKey}
        emptyMessage={
          isFiltered
            ? t("No products match these filters")
            : t("No products yet. Add the first one.")
        }
      />

      {deleting ? (
        <DeleteDialog
          title={t("Delete {0}?", deleting.name)}
          description={t(
            "The product is deleted for good. This can't be undone."
          )}
          onConfirm={() => remove.mutate(deleting._id)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
