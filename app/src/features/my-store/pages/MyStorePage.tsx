import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { ChevronRight, Search, Truck } from "lucide-react"
import { StatGrid } from "@/components/StatGrid"
import { Input } from "@/components/ui/input"
import { useStockouts } from "@/features/stockouts/hooks"
import { ITEM_COUNT_LABEL, formatAmount } from "@/lib/format"
import { PageHeader } from "@/components/PageHeader"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useStore } from "@/features/stores/hooks"
import { useCategories } from "@/features/categories/hooks"
import { ProductImageCell } from "@/components/ProductImageCell"
import {
  formatInventoryItemLabel,
  getPriceCurrency,
} from "@/features/products/utils"
import { t } from "@/lib/i18n"

type PopulatedStoreItem = {
  item_id: {
    _id: string
    name: string
    category?: string | { name: string } | null
    price?: { amount: number; currency: string }
    prices?: Array<{ amount?: number; currency?: string }>
    image?: string | null
  }
  quantity: number
  price: number
  _id?: string
}

function getTotalValue(items: PopulatedStoreItem[]) {
  return items.reduce((sum, item) => sum + item.quantity * item.price, 0)
}

function getTotalItems(items: PopulatedStoreItem[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0)
}

export function MyStorePage() {
  const { data: session } = useAuthSession()
  const storeId = session?.store
  const { data: store, isLoading } = useStore(storeId || "")
  const { data: categories } = useCategories()
  const { data: stockouts } = useStockouts()
  const pending = stockouts?.filter((s) => s.status === "pending")
  const [query, setQuery] = useState("")

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>()
    categories?.forEach((c) => map.set(c._id, c.name))
    return map
  }, [categories])

  const items = ((store?.items || []) as unknown as PopulatedStoreItem[])
    .filter((item) => item.quantity > 0 && item.item_id?._id)
    .sort((a, b) =>
      (a.item_id?.name || "").localeCompare(b.item_id?.name || "")
    )

  const search = query.trim().toLowerCase()
  const visibleItems = items.filter((item) =>
    item.item_id.name.toLowerCase().includes(search)
  )

  function getCategoryName(item: PopulatedStoreItem) {
    const cat = item.item_id?.category
    if (!cat) return "—"
    if (typeof cat === "string") return categoryMap.get(cat) || cat
    return cat.name || "—"
  }

  const columns: ColumnDef<PopulatedStoreItem>[] = [
    {
      header: t("Product"),
      cell: (item) => (
        <div className="flex items-center gap-3">
          <ProductImageCell
            image={item.item_id?.image || undefined}
            altName={item.item_id?.name || t("Product image")}
          />
          <span className="font-medium">
            {formatInventoryItemLabel(
              item.item_id?.name || t("Unknown"),
              item.price,
              item.item_id
                ? getPriceCurrency(item.item_id, item.price)
                : undefined
            )}
          </span>
        </div>
      ),
    },
    {
      header: t("Category"),
      cell: getCategoryName,
    },
    {
      header: t("Quantity"),
      cell: (item) => item.quantity,
      className: "w-[90px] text-right",
    },
    {
      header: t("Unit price"),
      cell: (item) => formatAmount(item.price),
      className: "w-[100px] text-right whitespace-nowrap",
    },
    {
      header: t("Value"),
      cell: (item) => formatAmount(item.quantity * item.price),
      className: "w-[100px] text-right whitespace-nowrap",
    },
  ]

  return (
    <div className="page-fill w-full gap-4">
      <PageHeader
        title={t("My store")}
        description={
          store
            ? store.address
            : storeId
              ? t("Loading store…")
              : t("No store is assigned to your account")
        }
        keepDescription={!storeId}
      />

      {store ? (
        <StatGrid
          items={[
            {
              label: t("Stock value"),
              value: formatAmount(getTotalValue(items)),
            },
            { label: t("Products"), value: formatAmount(items.length) },
            { label: ITEM_COUNT_LABEL, value: formatAmount(getTotalItems(items)) },
          ]}
        />
      ) : null}

      {pending?.length ? (
        <Link
          to="/good-ins"
          className="flex min-h-14 shrink-0 items-center gap-3 rounded-xl bg-brand/12 px-4 py-3 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-brand/20"
        >
          <Truck className="size-5 shrink-0 text-brand" strokeWidth={1.5} />
          <span className="flex-1 font-medium">
            {pending.length === 1
              ? t("1 delivery is waiting for you to accept")
              : t(
                  "{0} deliveries are waiting for you to accept",
                  pending.length
                )}
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      ) : null}

      {store ? (
        <div className="relative shrink-0">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t("Search this store")}
            placeholder={t("Search this store")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 max-sm:pl-9"
          />
        </div>
      ) : null}

      <div className="page-fill-body">
        <DataTable
          data={visibleItems}
          columns={columns}
          keyExtractor={(item) => item._id || item.item_id._id}
          loading={isLoading}
          emptyMessage={
            query ? t("No products match") : t("No products in stock")
          }
          fixedHeader
          mobileRow={(item) => ({
            name: item.item_id.name,
            media: (
              <ProductImageCell
                image={item.item_id.image || undefined}
                altName={item.item_id.name}
              />
            ),
            title: item.item_id.name,
            detail: getCategoryName(item),
            value:
              `${formatAmount(item.price)} ${getPriceCurrency(item.item_id, item.price) ?? ""}`.trim(),
            note: t("{0} left", formatAmount(item.quantity)),
          })}
        />
      </div>
    </div>
  )
}
