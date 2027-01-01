import { formatAmount } from "@/lib/format"
import { useMemo } from "react"
import { NUMBER_CELL, PageHeader, Stats } from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useStore } from "@/features/stores/hooks"
import { useCategories } from "@/features/categories/hooks"
import { money } from "@/lib/erp-format"
import { cn } from "@/lib/utils"
import { ProductCode, ProductImageCell } from "@/components/ProductImageCell"
import {
  formatInventoryItemLabel,
  getPriceCurrency,
} from "@/features/products/utils"
import { t } from "@/lib/i18n"

type PopulatedStoreItem = {
  item_id: {
    _id: string
    name: string
    code?: string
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
  const { data: store, isLoading, error, refetch } = useStore(storeId || "")
  const { data: categories } = useCategories()

  const showsStats = !!storeId && !error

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

  const getName = (item: PopulatedStoreItem) =>
    formatInventoryItemLabel(
      item.item_id?.name || t("Unknown"),
      item.price,
      item.item_id ? getPriceCurrency(item.item_id, item.price) : undefined
    )
  const getCategory = (item: PopulatedStoreItem) => {
    const category = item.item_id?.category
    return typeof category === "string"
      ? categoryMap.get(category) || category
      : category?.name
  }

  const columns: ColumnDef<PopulatedStoreItem>[] = [
    {
      header: t("Product"),
      value: (item) =>
        [getName(item), item.item_id?.code].filter(Boolean).join(" "),
      cell: (item) => (
        <div className="flex items-center gap-3">
          <ProductImageCell
            image={item.item_id?.image || undefined}
            altName={item.item_id?.name || t("Product image")}
          />
          <span className="flex flex-col">
            <span className="font-medium">{getName(item)}</span>
            <ProductCode code={item.item_id?.code} />
          </span>
        </div>
      ),
    },
    {
      header: t("Category"),
      value: getCategory,
      cell: (item) => getCategory(item) || "–",
    },
    {
      header: t("Quantity"),
      value: (item) => item.quantity,
      cell: (item) => item.quantity,
      className: NUMBER_CELL,
    },
    {
      header: t("Unit price"),
      value: (item) => item.price,
      cell: (item) => money(item.price),
      className: NUMBER_CELL,
    },
    {
      header: t("Value"),
      value: (item) => item.quantity * item.price,
      cell: (item) => money(item.quantity * item.price),
      className: NUMBER_CELL,
    },
  ]

  return (
    <div
      className={cn(
        "page-grid page-fill gap-y-5",
        showsStats
          ? "grid-rows-[auto_auto_minmax(18rem,1fr)]"
          : "grid-rows-[auto_minmax(18rem,1fr)]"
      )}
    >
      <PageHeader
        title={t("My store")}
        description={
          store
            ? [store.name, store.address].filter(Boolean).join(", ")
            : storeId
              ? t("Loading store…")
              : t("No store is assigned to your account")
        }
      />

      {showsStats ? (
        <Stats
          loading={isLoading}
          items={[
            {
              label: t("Products"),
              value: items.length.toLocaleString("en-US"),
            },
            {
              label: t("In stock"),
              value: getTotalItems(items).toLocaleString("en-US"),
            },
            { label: t("Total value"), value: money(getTotalValue(items)) },
          ]}
        />
      ) : null}

      <div className="page-fill-body">
        <DataTable
          data={items}
          columns={columns}
          keyExtractor={(item) => item._id || item.item_id._id}
          loading={isLoading}
          error={error}
          onRetry={refetch}
          mobileRow={(item) => ({
            media: (
              <ProductImageCell
                image={item.item_id.image || undefined}
                altName={item.item_id.name}
              />
            ),
            title: item.item_id.name,
            detail: [item.item_id.code, getCategory(item)]
              .filter(Boolean)
              .join(" · "),
            value:
              `${formatAmount(item.price)} ${getPriceCurrency(item.item_id, item.price) ?? ""}`.trim(),
            note: t("{0} left", formatAmount(item.quantity)),
          })}
          search={t("Search products")}
          emptyMessage={t("No products in stock")}
          fixedHeader
          pinFirst
        />
      </div>
    </div>
  )
}
