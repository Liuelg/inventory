import { formatMoment } from "@/lib/erp-format"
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
import { t } from "@/lib/i18n"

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
      header: t("Date"),
      value: (s) => time(s.date),
      cell: (s) => (s.date ? formatMoment(s.date) : "—"),
      className: "w-[120px]",
    },
    {
      header: t("Image"),
      className: "w-[72px]",
      cell: (s) => (
        <ProductImageCell
          image={getStockImage(s)}
          altName={
            s.items.length === 1 ? getProductName(s.items[0]) : t("Stock Entry")
          }
        />
      ),
    },
    {
      header: t("Products"),
      value: (s) => s.items.map(getProductName).join(", "),
      cell: (s) => formatItems(s.items),
    },

    {
      header: t("Category"),
      value: getCategories,
      cell: (s) => getCategories(s) || "—",
    },
    {
      header: t("Remaining"),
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
          { label: t("Edit"), icon: Pencil, onSelect: () => onEdit(s) },
          {
            label: t("Delete"),
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleteId(s._id),
          },
        ]}
        mobileRow={(s) => ({
          media: <ProductImageCell image={getStockImage(s)} />,
          title: formatItems(s.items),
          detail: [formatMoment(s.date), getCategories(s)]
            .filter(Boolean)
            .join(" · "),
          onPress: () => onEdit(s),
        })}
        rowName={(s) => formatItems(s.items)}
        keyExtractor={(s) => s._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search product or category")}
        emptyMessage={t("No stock yet")}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Are you sure?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("This action permanently deletes this stock entry.")}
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
    </div>
  )
}
