import { useMemo, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useStoreDaily } from "@/features/dashboard/hooks"
import { useCategories } from "@/features/categories/hooks"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx"
import { ArrowLeftIcon, Trash2 } from "lucide-react"
import { useDeleteStoreItem } from "@/features/stores/hooks"
import type {
  StoreSale,
  StoreRemainingProduct,
} from "@/features/dashboard/types"
import { StatGrid } from "@/components/StatGrid"
import { formatAmount, formatTime } from "@/lib/format"
import { ProductImageCell } from "@/components/ProductImageCell"
import {
  formatInventoryItemLabel,
  getPriceCurrency,
} from "@/features/products/utils"
import { t } from "@/lib/i18n"

function formatCurrency(amount: number) {
  return amount.toFixed(2)
}

type UnifiedRow = {
  key: string
  storeItemId: string
  productId: string
  image: string | null
  name: string
  category: string
  quantity: number
  price: number
}

function buildUnifiedRows(products: StoreRemainingProduct[]): UnifiedRow[] {
  return products
    .filter((p) => p.product._id)
    .map((p) => ({
      key: p.storeItemId,
      storeItemId: p.storeItemId,
      productId: p.product._id,
      image: p.product.image || null,
      name: formatInventoryItemLabel(
        p.product.name,
        p.price,
        getPriceCurrency(p.product, p.price)
      ),
      category:
        typeof p.product.category === "string" ? p.product.category : "—",
      quantity: p.quantity,
      price: p.price,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function StoreDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, isLoading } = useStoreDaily(id || "")
  const deleteItem = useDeleteStoreItem()
  const [deleteRow, setDeleteRow] = useState<UnifiedRow | null>(null)
  const { data: categories } = useCategories()

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>()
    categories?.forEach((c) => map.set(c._id, c.name))
    return map
  }, [categories])

  const rows = data?.remainingProducts
    ? buildUnifiedRows(data.remainingProducts)
    : []

  async function handleDelete() {
    if (!id || !deleteRow) return
    await deleteItem.mutateAsync({ storeId: id, itemId: deleteRow.storeItemId })
    setDeleteRow(null)
  }

  const saleColumns: ColumnDef<StoreSale>[] = [
    {
      header: t("Invoice"),
      cell: (s) => <span className="font-medium">{s.invoiceNumber}</span>,
      className: "w-[120px]",
    },
    {
      header: t("Customer"),
      cell: (s) => s.customerName || "—",
    },
    {
      header: t("Sales Person"),
      cell: (s) => s.salesName || "—",
    },
    {
      header: t("Items"),
      cell: (s) => s.items.map((i) => `${i.name} (${i.quantity})`).join(", "),
    },
    {
      header: t("Total"),
      cell: (s) => formatCurrency(s.totalAmount),
      className: "w-[100px] text-right whitespace-nowrap",
    },
    {
      header: t("Processed By"),
      cell: (s) => s.processedBy,
    },
    {
      header: t("Time"),
      cell: (s) =>
        s.date_time ? new Date(s.date_time).toLocaleTimeString() : "—",
      className: "w-[100px]",
    },
  ]

  const remainingColumns: ColumnDef<UnifiedRow>[] = [
    {
      header: t("Product"),
      cell: (r) => (
        <div className="flex items-center gap-3">
          <ProductImageCell
            image={r.image || undefined}
            altName={r.name || t("Product image")}
          />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{r.name}</span>
          </div>
        </div>
      ),
    },
    {
      header: t("Category"),
      cell: (r) => {
        if (!r.category) return "—"
        return categoryMap.get(r.category) || r.category
      },
    },
    {
      header: t("Quantity"),
      cell: (r) => r.quantity,
      className: "w-[90px] text-right",
    },
    {
      header: t("Price"),
      cell: (r) => formatCurrency(r.price),
      className: "w-[100px] text-right whitespace-nowrap",
    },
    {
      header: "",
      className: "w-[50px]",
      cell: (r) => (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={() => setDeleteRow(r)}
          disabled={!r.storeItemId}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      ),
    },
  ]

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          className="w-fit max-md:hidden"
          onClick={() => navigate("/")}
        >
          <ArrowLeftIcon className="mr-1 size-4" />
          {t("Back to dashboard")}
        </Button>

        <div>
          <h1 className="text-[28px] leading-tight font-medium max-md:text-2xl">
            {data?.store.name || t("Store Detail")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data?.store.address || t("Loading…")}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : data ? (
        <>
          {/* Today's Summary Cards */}
          <StatGrid
            items={[
              {
                label: t("Sales today, USD"),
                value: formatAmount(data.todaySales.totalSales),
              },
              { label: t("Orders"), value: data.todaySales.transactions },
              { label: t("Items sold"), value: data.todaySales.itemsSold },
            ]}
          />

          {/* Tables scroll together below the summary cards */}
          <div className="flex flex-col gap-6">
            {/* Today's Sales Table */}
            <div className="flex flex-col gap-2">
              <h2 className="text-base font-medium">{t("Today's sales")}</h2>
              <DataTable
                data={data.sales}
                columns={saleColumns}
                keyExtractor={(s) => s._id}
                emptyMessage={t("No sales today")}
                fixedHeader
                mobileRow={(s) => ({
                  name: s.invoiceNumber,
                  title: s.items
                    .map((i) =>
                      i.quantity > 1 ? `${i.name} × ${i.quantity}` : i.name
                    )
                    .join(", "),
                  detail: [s.invoiceNumber, s.salesName]
                    .filter(Boolean)
                    .join(" · "),
                  value: formatAmount(s.totalAmount),
                  note: s.date_time ? formatTime(s.date_time) : undefined,
                })}
              />
            </div>

            {/* In stock — Unified Table */}
            <div className="flex flex-col gap-2">
              <h2 className="text-base font-medium">{t("In stock")}</h2>
              <DataTable
                data={rows}
                columns={remainingColumns}
                keyExtractor={(r) => r.key}
                emptyMessage={t("No products in stock")}
                fixedHeader
                mobileRow={(r) => ({
                  name: r.name,
                  media: (
                    <ProductImageCell
                      image={r.image || undefined}
                      altName={r.name}
                    />
                  ),
                  title: r.name,
                  detail: categoryMap.get(r.category) || r.category,
                  value: formatAmount(r.quantity),
                  actions: [
                    {
                      label: t("Remove from store"),
                      icon: Trash2,
                      destructive: true,
                      disabled: !r.storeItemId,
                      onSelect: () => setDeleteRow(r),
                    },
                  ],
                })}
              />
            </div>
          </div>
        </>
      ) : null}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteRow} onOpenChange={() => setDeleteRow(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Remove from store?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                'This will remove "{0}" from the store inventory.',
                deleteRow?.name ?? ""
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteRow(null)}>
              {t("Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete}>
              {t("Remove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
