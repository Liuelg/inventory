import { plural } from "@/lib/format"
import { useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Eye, Pencil, Trash2 } from "lucide-react"
import { useAuthSession } from "@/hooks/use-auth-session"
import { useDeleteProductGroup, useProductGroups } from "../hooks"
import type { ProductGroup, ProductGroupItem } from "../types"
import { t } from "@/lib/i18n"

interface ProductGroupTableProps {
  onEdit: (group: ProductGroup) => void
}

function getName(
  value: string | { _id: string; name?: string } | undefined | null
): string {
  if (!value) return "-"
  if (typeof value === "string") return value || "-"
  return value.name || "-"
}

function ProductDetailRow({ item }: { item: ProductGroupItem }) {
  const product =
    typeof item.product === "object"
      ? item.product
      : { _id: item.product as string }

  return (
    <div className="flex items-center gap-3 border-b py-2 last:border-b-0">
      {product.image ? (
        <img
          src={product.image}
          alt={product.name ?? t("Product")}
          className="h-10 w-10 shrink-0 rounded-md border object-cover"
        />
      ) : (
        <div className="h-10 w-10 shrink-0 rounded-md border bg-muted" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {product.name || t("Unnamed product")}
        </p>
        <p className="text-xs text-muted-foreground">
          {getName(product.category)}
          {product.subCategory ? <> › {getName(product.subCategory)}</> : null}
        </p>
      </div>
      <span className="shrink-0 text-sm font-medium text-muted-foreground">
        x{item.quantity}
      </span>
    </div>
  )
}

export function ProductGroupTable({ onEdit }: ProductGroupTableProps) {
  const { data: groups, isLoading, error, refetch } = useProductGroups()
  const { data: session } = useAuthSession()
  const isAdmin = session?.role === "admin"
  const remove = useDeleteProductGroup()
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [previewGroup, setPreviewGroup] = useState<ProductGroup | null>(null)
  const [detailGroup, setDetailGroup] = useState<ProductGroup | null>(null)

  const columns: ColumnDef<ProductGroup>[] = [
    {
      header: t("Image"),
      className: "w-[72px]",
      cell: (group) =>
        group.image ? (
          <button
            type="button"
            onClick={() => setPreviewGroup(group)}
            className="cursor-zoom-in"
          >
            <img
              src={group.image}
              alt={group.name}
              className="h-10 w-10 rounded-md border object-cover"
            />
          </button>
        ) : (
          <div className="h-10 w-10 rounded-md border bg-muted" />
        ),
    },
    {
      header: t("Name"),
      value: (group) => group.name,
      cell: (group) => <span className="font-medium">{group.name || "-"}</span>,
    },
    {
      header: t("Category"),
      value: (group) =>
        typeof group.category === "string"
          ? group.category
          : group.category?.name,
      cell: (group) =>
        typeof group.category === "string"
          ? group.category || "-"
          : group.category?.name || "-",
    },
    {
      header: t("Products"),
      value: (group) => group.items?.length ?? 0,
      cell: (group) => (
        <button
          type="button"
          onClick={() => setDetailGroup(group)}
          className="text-sm text-primary hover:underline"
        >
          {plural(group.items?.length || 0, "product")}
        </button>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={groups ?? []}
        columns={columns}
        actions={(group) => [
          {
            label: t("View details"),
            icon: Eye,
            onSelect: () => setDetailGroup(group),
          },
          { label: t("Edit"), icon: Pencil, onSelect: () => onEdit(group) },
          ...(isAdmin
            ? [
                {
                  label: t("Delete"),
                  icon: Trash2,
                  destructive: true,
                  onSelect: () => setDeleteId(group._id),
                },
              ]
            : []),
        ]}
        rowName={(group) => group.name}
        keyExtractor={(group) => group._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search product groups")}
        emptyMessage={t("No product groups yet")}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Are you sure?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("This action permanently deletes this product group.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteId(null)}>
              {t("Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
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

      {/* Image preview */}
      <Dialog open={!!previewGroup} onOpenChange={() => setPreviewGroup(null)}>
        <DialogContent className="max-w-3xl overflow-hidden p-0">
          <DialogTitle className="sr-only">
            {previewGroup?.name ?? t("Product group image")}
          </DialogTitle>
          {previewGroup?.image ? (
            <img
              src={previewGroup.image}
              alt={previewGroup.name}
              className="h-auto max-h-[80vh] w-full object-contain"
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Product detail */}
      <Dialog open={!!detailGroup} onOpenChange={() => setDetailGroup(null)}>
        <DialogContent className="max-h-[80vh] max-w-md overflow-auto">
          <DialogHeader>
            <DialogTitle>{detailGroup?.name ?? t("Product Group")}</DialogTitle>
          </DialogHeader>
          <div className="mt-2 flex flex-col gap-1">
            {detailGroup?.items.map((item, idx) => (
              <ProductDetailRow key={idx} item={item} />
            ))}
            {(!detailGroup?.items || detailGroup.items.length === 0) && (
              <p className="py-4 text-center text-sm text-muted-foreground">
                {t("No products in this group.")}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
