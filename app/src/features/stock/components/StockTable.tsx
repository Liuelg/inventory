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
import { Pencil, Trash2 } from "lucide-react"
import { useDeleteStock, useStocks } from "../hooks"
import type { Stock } from "../types"
import { time } from "@/lib/utils"
import { ProductImageCell } from "@/components/ProductImageCell"
import {
  getProductImageUrl,
  formatVariantLabel,
} from "@/features/products/utils"

interface StockTableProps {
  onEdit: (stock: Stock) => void
}

function getProductName(item: Stock["items"][number]) {
  if (typeof item.item_id === "string") return item.item_id
  if (item.item_id?.name) {
    return formatVariantLabel(
      item.item_id as {
        name: string
        price?: { amount?: number; currency?: string } | null
        prices?: Array<{ amount?: number; currency?: string }> | null
      },
      item.price
    )
  }
  return "—"
}

function getProductCategory(item: Stock["items"][number]) {
  if (typeof item.item_id === "string") return "—"
  const cat = item.item_id?.category
  if (!cat) return "—"
  if (typeof cat === "string") return cat
  return cat.name ?? "—"
}

function formatItems(items: Stock["items"]) {
  if (items.length === 0) return "—"
  if (items.length === 1) {
    const name = getProductName(items[0])
    return name
  }
  return `${items.length} products`
}

function formatRemaining(items: Stock["items"]) {
  return items.reduce((sum, i) => sum + (i.remaining ?? 0), 0)
}

function getCategories(stock: Stock) {
  return [...new Set(stock.items.map(getProductCategory))].join(", ")
}

function getStockImage(stock: Stock) {
  const firstItem = stock.items?.[0]?.item_id
  if (firstItem && typeof firstItem !== "string") {
    return getProductImageUrl(firstItem.image)
  }
  return undefined
}

export function StockTable({ onEdit }: StockTableProps) {
  const { data: stocks, isLoading, error, refetch } = useStocks()

  const remove = useDeleteStock()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const columns: ColumnDef<Stock>[] = [
    {
      header: "Date",
      value: (s) => time(s.date),
      cell: (s) => (s.date ? new Date(s.date).toLocaleDateString() : "—"),
      className: "w-[120px]",
    },
    {
      header: "Image",
      className: "w-[72px]",
      cell: (s) => (
        <ProductImageCell
          image={getStockImage(s)}
          altName={
            s.items.length === 1 ? getProductName(s.items[0]) : "Stock Entry"
          }
        />
      ),
    },
    {
      header: "Products",
      value: (s) => s.items.map(getProductName).join(", "),
      cell: (s) => formatItems(s.items),
    },

    {
      header: "Category",
      value: getCategories,
      cell: (s) => getCategories(s) || "—",
    },
    {
      header: "Remaining",
      value: (s) => formatRemaining(s.items),
      cell: (s) => formatRemaining(s.items),
      className: "w-[90px] text-right",
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={stocks ?? []}
        columns={columns}
        actions={(s) => [
          { label: "Edit", icon: Pencil, onSelect: () => onEdit(s) },
          {
            label: "Delete",
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleteId(s._id),
          },
        ]}
        rowName={(s) => formatItems(s.items)}
        keyExtractor={(s) => s._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search="Search product or category"
        emptyMessage="No stock yet"
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action permanently deletes this stock entry.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteId(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
              onClick={() => {
                if (deleteId) remove.mutate(deleteId)
                setDeleteId(null)
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
