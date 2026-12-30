import { useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import { useStoreDaily } from "@/features/dashboard/hooks"
import { useCategories } from "@/features/categories/hooks"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Trash2 } from "lucide-react"
import { useDeleteStoreItem } from "@/features/stores/hooks"
import type {
  StoreSale,
  StoreRemainingProduct,
} from "@/features/dashboard/types"
import { time } from "@/lib/utils"
import { useNamePage } from "@/lib/page-name"
import {
  BackLink,
  ErrorText,
  NUMBER_CELL,
  PageHeader,
  Stats,
} from "@/components/erp"
import { DeleteDialog } from "@/components/inventory"
import { money } from "@/lib/erp-format"
import { ProductCode, ProductImageCell } from "@/components/ProductImageCell"
import {
  formatInventoryItemLabel,
  getPriceCurrency,
} from "@/features/products/utils"

type UnifiedRow = {
  key: string
  storeItemId: string
  productId: string
  image: string | null
  name: string
  code?: string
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
      code: p.product.code,
      name: formatInventoryItemLabel(
        p.product.name,
        p.price,
        getPriceCurrency(p.product, p.price)
      ),
      category:
        typeof p.product.category === "string" ? p.product.category : "–",
      quantity: p.quantity,
      price: p.price,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function StoreDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, error, refetch } = useStoreDaily(id || "")
  useNamePage(data?.store.name)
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

  const saleColumns: ColumnDef<StoreSale>[] = [
    {
      header: "Invoice",
      value: (s) => s.invoiceNumber,
      cell: (s) => <span className="font-medium">{s.invoiceNumber}</span>,
    },
    {
      header: "Customer",
      value: (s) => s.customerName,
      cell: (s) => s.customerName || "–",
    },
    {
      header: "Sales person",
      value: (s) => s.salesName,
      cell: (s) => s.salesName || "–",
    },
    {
      header: "Items",
      value: (s) => s.items.map((i) => i.name).join(", "),
      cell: (s) => s.items.map((i) => `${i.name} (${i.quantity})`).join(", "),
    },
    {
      header: "Total",
      value: (s) => s.totalAmount,
      cell: (s) => money(s.totalAmount),
      className: NUMBER_CELL,
    },
    {
      header: "Processed by",
      value: (s) => s.processedBy,
      cell: (s) => s.processedBy,
    },
    {
      header: "Time",
      value: (s) => time(s.date_time),
      cell: (s) =>
        s.date_time
          ? new Date(s.date_time).toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
            })
          : "–",
    },
  ]

  const remainingColumns: ColumnDef<UnifiedRow>[] = [
    {
      header: "Product",
      value: (r) => [r.name, r.code].filter(Boolean).join(" "),
      cell: (r) => (
        <div className="flex items-center gap-3">
          <ProductImageCell
            image={r.image || undefined}
            altName={r.name || "Product image"}
          />
          <span className="flex flex-col">
            <span className="font-medium">{r.name}</span>
            <ProductCode code={r.code} />
          </span>
        </div>
      ),
    },
    {
      header: "Category",
      value: (r) => categoryMap.get(r.category) || r.category,
      cell: (r) => {
        if (!r.category) return "–"
        return categoryMap.get(r.category) || r.category
      },
    },
    {
      header: "Quantity",
      value: (r) => r.quantity,
      cell: (r) => r.quantity,
      className: NUMBER_CELL,
    },
    {
      header: "Price",
      value: (r) => r.price,
      cell: (r) => money(r.price),
      className: NUMBER_CELL,
    },
  ]

  return (
    <div className="page-grid gap-y-6">
      <BackLink to="/stores">Stores</BackLink>
      <PageHeader
        title={data?.store.name || "Store"}
        description={data?.store.address || (isLoading ? "Loading" : undefined)}
      />

      {error && !data ? (
        <div className="flex flex-col items-start gap-3">
          <ErrorText>{error.message}</ErrorText>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <Stats
            loading={isLoading}
            items={[
              {
                label: "Sales today",
                value: money(data?.todaySales.totalSales ?? 0),
              },
              {
                label: "Transactions",
                value: String(data?.todaySales.transactions ?? 0),
              },
              {
                label: "Items sold",
                value: String(data?.todaySales.itemsSold ?? 0),
              },
            ]}
          />

          <section className="flex flex-col gap-3">
            <h2 className="text-base font-medium">Sold today</h2>
            <DataTable
              data={data?.sales ?? []}
              columns={saleColumns}
              keyExtractor={(s) => s._id}
              loading={isLoading}
              name="sales"
              search="Search today's sales"
              emptyMessage="No sales recorded today"
              fixedHeader
              pinFirst
            />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-base font-medium">Products left</h2>
            <DataTable
              data={rows}
              columns={remainingColumns}
              actions={(r) => [
                {
                  label: "Remove",
                  icon: Trash2,
                  destructive: true,
                  disabled: !r.storeItemId,
                  onSelect: () => setDeleteRow(r),
                },
              ]}
              rowName={(r) => r.name}
              keyExtractor={(r) => r.key}
              loading={isLoading}
              name="products"
              search="Search products"
              emptyMessage="No products in stock"
              fixedHeader
            />
          </section>
        </>
      )}

      {deleteRow ? (
        <DeleteDialog
          title={`Remove ${deleteRow.name}?`}
          description="It is taken out of this store's stock."
          action="Remove"
          onConfirm={() => {
            if (!id) return
            deleteItem.mutate({ storeId: id, itemId: deleteRow.storeItemId })
          }}
          onClose={() => setDeleteRow(null)}
        />
      ) : null}
    </div>
  )
}
