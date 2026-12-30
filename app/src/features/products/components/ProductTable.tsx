import { useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { DeleteDialog } from "@/components/inventory"
import { ProductImageCell } from "@/components/ProductImageCell"
import { Pencil, Trash2 } from "lucide-react"
import { useAuthSession } from "@/hooks/use-auth-session"
import { useDeleteProduct } from "../hooks"
import type { Product } from "../types"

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
      header: "Product",
      value: (product) => product.name,
      cell: (product) => (
        <span className="flex items-center gap-3">
          <ProductImageCell
            image={product.image}
            altName={product.name || "Product image"}
          />
          <span className="font-medium">{product.name || "–"}</span>
        </span>
      ),
    },
    {
      header: "Code",
      value: (product) => product.code,
      cell: (product) => product.code || "–",
      className: "whitespace-nowrap",
    },
    {
      header: "Category",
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
      header: "Subcategory",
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
          { label: "Edit", icon: Pencil, onSelect: () => onEdit(product) },
          ...(isAdmin
            ? [
                {
                  label: "Delete",
                  icon: Trash2,
                  destructive: true,
                  onSelect: () => setDeleting(product),
                },
              ]
            : []),
        ]}
        rowName={(product) => product.name}
        keyExtractor={(product) => product._id}
        loading={isLoading}
        error={error}
        onRetry={onRetry}
        filterKey={filterKey}
        emptyMessage={
          isFiltered
            ? "No products match these filters"
            : "No products yet. Add the first one."
        }
      />

      {deleting ? (
        <DeleteDialog
          title={`Delete ${deleting.name}?`}
          description="The product is deleted for good. This can't be undone."
          onConfirm={() => remove.mutate(deleting._id)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
