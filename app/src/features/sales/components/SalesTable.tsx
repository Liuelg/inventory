import { useEffect, useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { Button } from "@/components/ui/button"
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
  DialogDescription,
} from "@/components/ui/dialog"
import { Pencil, ReceiptText, Trash2, Eye } from "lucide-react"
import type { MobileRow } from "@/components/MobileList"
import { useIsMobile } from "@/hooks/use-mobile"
import { formatDate } from "@/lib/date"
import {
  ITEM_COUNT_LABEL,
  formatAmount,
  formatDay,
  formatTime,
  plural,
} from "@/lib/format"
import { useDeleteSale } from "../hooks"
import { EInvoiceBadge } from "@/features/einvoices/components/EInvoiceBadge"
import { useAuthSession } from "@/hooks/use-auth-session"
import { ProductImageCell } from "@/components/ProductImageCell"
import { getCurrencySymbol } from "./CurrencySelector"
import { formatVariantLabel } from "@/features/products/utils"
import type { Sale, SaleItem, SaleLineItemRow } from "../types"
import type { CurrencyCode, CurrencyRates } from "@/features/currency/types"
import { t } from "@/lib/i18n"

function getStoreName(store: Sale["store"]) {
  if (!store) return "-"
  if (typeof store === "string") return store
  return store.name || store._id || "-"
}

function getTotalItems(sale: Sale) {
  return sale.items.reduce((sum, item) => sum + item.quantity, 0)
}

function getProductName(item: SaleItem): string {
  if (typeof item.item_id === "object" && item.item_id !== null) {
    if (item.price != null) {
      return formatVariantLabel(item.item_id, item.price)
    }
    return formatVariantLabel(item.item_id, 0)
  }
  return t("Unknown")
}

/** The name alone: a phone row already shows the price */
function getShortName(item?: SaleItem): string {
  if (typeof item?.item_id === "object" && item.item_id !== null)
    return item.item_id.name
  return t("Unknown")
}

const CURRENCY_NAMES: Record<string, string> = {
  EUR: "EUR",
  USD: "USD",
  BIRR: t("Birr"),
  VISA: t("USD Visa"),
  GBP: "GBP",
}

function getProductImage(item: SaleItem): string | undefined {
  if (item.image) return item.image
  if (typeof item.item_id === "object" && item.item_id !== null)
    return item.item_id.image
  return undefined
}

function getSaleCurrencies(sale: Sale): { label: string; total: number }[] {
  const sums = { eur: 0, usd: 0, birr: 0, visa: 0, gbp: 0 }
  for (const item of sale.items) {
    sums.eur += item.eur || 0
    sums.usd += item.usd || 0
    sums.birr += item.birr || 0
    sums.visa += item.visa || 0
    sums.gbp += item.gbp || 0
  }
  const map = [
    { label: "EUR", total: sums.eur },
    { label: "USD", total: sums.usd },
    { label: "BIRR", total: sums.birr },
    { label: "VISA", total: sums.visa },
    { label: "GBP", total: sums.gbp },
  ]
  return map.filter((c) => c.total > 0)
}

function getItemCurrencies(item: SaleItem): { label: string; total: number }[] {
  const map = [
    { label: "EUR", total: item.eur || 0 },
    { label: "USD", total: item.usd || 0 },
    { label: "BIRR", total: item.birr || 0 },
    { label: "VISA", total: item.visa || 0 },
    { label: "GBP", total: item.gbp || 0 },
  ]
  return map.filter((c) => c.total > 0)
}

function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: CurrencyRates
): number {
  if (from === to) return amount
  if (!rates || !rates[from] || !rates[to]) return amount
  // Convert to base (USD) then to target
  const amountInBase = amount / rates[from]
  return amountInBase * rates[to]
}

function hasRealRates(rates?: CurrencyRates): boolean {
  if (!rates) return false
  // Rates are "real" if at least one is not the default of 1
  return (
    rates.eur !== 1 ||
    rates.usd !== 1 ||
    rates.birr !== 1 ||
    rates.visa !== 1 ||
    rates.gbp !== 1
  )
}

function getConvertedTotal(
  sale: Sale,
  targetCurrency: CurrencyCode,
  latestRates: CurrencyRates
): number {
  // If the sale has REAL stored rates (not all 1s), totalAmount is the
  // USD-equivalent computed at sale time. Convert it using those rates.
  if (sale.rates && hasRealRates(sale.rates)) {
    const safeRates = {
      eur: sale.rates.eur > 0 ? sale.rates.eur : 1,
      usd: sale.rates.usd > 0 ? sale.rates.usd : 1,
      birr: sale.rates.birr > 0 ? sale.rates.birr : 1,
      visa: sale.rates.visa > 0 ? sale.rates.visa : 1,
      gbp: sale.rates.gbp > 0 ? sale.rates.gbp : 1,
    }
    return sale.totalAmount * safeRates[targetCurrency]
  }

  // Fallback for old sales with fake stored rates (all 1s) or no rates:
  // convert each item's currencies using the latest live rates.
  let total = 0
  for (const item of sale.items) {
    total += convertCurrency(item.eur || 0, "eur", targetCurrency, latestRates)
    total += convertCurrency(item.usd || 0, "usd", targetCurrency, latestRates)
    total += convertCurrency(
      item.birr || 0,
      "birr",
      targetCurrency,
      latestRates
    )
    total += convertCurrency(
      item.visa || 0,
      "visa",
      targetCurrency,
      latestRates
    )
    total += convertCurrency(item.gbp || 0, "gbp", targetCurrency, latestRates)
  }
  return total
}

function getItemConvertedTotal(
  item: SaleItem,
  targetCurrency: CurrencyCode,
  latestRates: CurrencyRates
): number {
  return (
    convertCurrency(item.eur || 0, "eur", targetCurrency, latestRates) +
    convertCurrency(item.usd || 0, "usd", targetCurrency, latestRates) +
    convertCurrency(item.birr || 0, "birr", targetCurrency, latestRates) +
    convertCurrency(item.visa || 0, "visa", targetCurrency, latestRates) +
    convertCurrency(item.gbp || 0, "gbp", targetCurrency, latestRates)
  )
}

interface SalesTableProps {
  sales: Sale[]
  lineItems?: SaleLineItemRow[]
  isLoading?: boolean
  onEdit: (sale: Sale) => void
  onReceipt: (saleId: string) => void
  displayCurrency: CurrencyCode
  rates: CurrencyRates
}

export function SalesTable({
  sales,
  lineItems,
  isLoading,
  onEdit,
  onReceipt,
  displayCurrency,
  rates,
}: SalesTableProps) {
  const remove = useDeleteSale()
  const { data: user } = useAuthSession()
  const isAdmin = user?.role === "admin"
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [detailSale, setDetailSale] = useState<Sale | null>(null)
  const [page, setPage] = useState(1)

  const isLineItemView = lineItems !== undefined
  const isMobile = useIsMobile()
  // Phones add rows to the end of the list instead of changing page
  const pageSize = isMobile ? 25 : 10
  const rowCount = isLineItemView ? (lineItems?.length ?? 0) : sales.length
  const pageCount = Math.max(1, Math.ceil(rowCount / pageSize))
  const currentPage = Math.min(page, pageCount)
  const firstRow = rowCount === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const lastRow = Math.min(currentPage * pageSize, rowCount)
  const start = isMobile ? 0 : (currentPage - 1) * pageSize
  const pagedSales = sales.slice(start, currentPage * pageSize)
  const pagedLineItems = lineItems?.slice(start, currentPage * pageSize)

  // The day's whole total, also when only part of the day is on screen
  const dayTotals = new Map<string, number>()
  if (isMobile) {
    const add = (sale: Sale, amount: number) => {
      const day = new Date(sale.date_time).toDateString()
      dayTotals.set(day, (dayTotals.get(day) ?? 0) + amount)
    }
    if (lineItems) {
      for (const { sale, item } of lineItems)
        add(sale, getItemConvertedTotal(item, displayCurrency, rates))
    } else {
      for (const sale of sales)
        add(sale, getConvertedTotal(sale, displayCurrency, rates))
    }
  }

  const money = (amount: number) =>
    `${getCurrencySymbol(displayCurrency)}${amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  const dayGroup = (sale: Sale) => {
    const day = new Date(sale.date_time).toDateString()
    return {
      key: day,
      label: formatDay(sale.date_time),
      note: money(dayTotals.get(day) ?? 0),
    }
  }

  // What the customer handed over, when that isn't the currency on display
  const paidNote = (paid: { label: string; total: number }[]) => {
    const shown = displayCurrency.toUpperCase()
    if (paid.length === 1 && paid[0].label === shown) return undefined
    return paid
      .map((p) => `${formatAmount(p.total)} ${CURRENCY_NAMES[p.label]}`)
      .join(" + ")
  }

  const mobileRow = (
    sale: Sale,
    items: SaleItem[],
    total: number,
    paid: { label: string; total: number }[]
  ): MobileRow => ({
    name: t("sale {0}", sale.invoiceNumber),
    media: (
      <ProductImageCell
        image={items.map(getProductImage).find(Boolean)}
        altName={getShortName(items[0])}
      />
    ),
    title: items
      .map((item) =>
        item.quantity > 1
          ? `${getShortName(item)} × ${item.quantity}`
          : getShortName(item)
      )
      .join(", "),
    detail: [
      sale.invoiceNumber,
      sale.date_time ? formatTime(sale.date_time) : undefined,
      sale.salesName,
    ]
      .filter(Boolean)
      .join(" · "),
    value: money(total),
    note: paidNote(paid),
    onPress: () => setDetailSale(sale),
    actions: [
      ...(sale.einvoice
        ? [
            {
              label: t("Tax receipt"),
              icon: ReceiptText,
              onSelect: () => onReceipt(sale._id),
            },
          ]
        : []),
      ...(isAdmin
        ? [{ label: t("Edit"), icon: Pencil, onSelect: () => onEdit(sale) }]
        : []),
      {
        label: t("Delete"),
        icon: Trash2,
        destructive: true,
        onSelect: () => setDeleteId(sale._id),
      },
    ],
  })

  useEffect(() => {
    setPage(1)
  }, [sales, lineItems])

  const saleColumns: ColumnDef<Sale>[] = [
    {
      header: t("Invoice"),
      cell: (sale) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-medium">{sale.invoiceNumber || "-"}</span>
          {sale.einvoice ? (
            <button type="button" onClick={() => onReceipt(sale._id)}>
              <EInvoiceBadge status={sale.einvoice.status} />
            </button>
          ) : null}
        </div>
      ),
      className: "w-[72px] sm:w-[120px]",
    },
    {
      header: t("Products"),
      cell: (sale) => {
        const names = sale.items.map(getProductName)
        const images = sale.items
          .map(getProductImage)
          .filter(Boolean) as string[]
        return (
          <div className="flex w-full items-start gap-2">
            {images.length > 0 && (
              <ProductImageCell
                image={images[0]}
                altName={names[0] || t("Product image")}
              />
            )}
            <div className="flex w-full min-w-0 flex-col">
              <span className="text-sm leading-tight break-words whitespace-normal">
                {names.join(", ") || "—"}
              </span>
            </div>
          </div>
        )
      },
      className:
        "max-w-[100px] sm:max-w-[180px] !whitespace-normal align-top break-words",
    },
    {
      header: t("Remarks"),
      cell: (sale) => sale.remarks || "-",
      className: "hidden sm:table-cell",
    },
    {
      header: t("Sales person"),
      cell: (sale) => sale.salesName || "-",
      className: "hidden sm:table-cell",
    },
    {
      header: t("Store"),
      cell: (sale) => getStoreName(sale.store),
      className: "hidden md:table-cell",
    },
    {
      header: ITEM_COUNT_LABEL,
      cell: (sale) => getTotalItems(sale),
      className: "hidden w-[60px] text-right sm:table-cell",
    },
    {
      header: t("Total"),
      cell: (sale) => {
        const currencies = getSaleCurrencies(sale)
        const converted = getConvertedTotal(sale, displayCurrency, rates)
        return (
          <div className="text-right">
            <div className="font-medium">
              {getCurrencySymbol(displayCurrency)}
              {converted.toFixed(2)}
            </div>
            {currencies.length > 0 && (
              <div className="mt-0.5 flex justify-end gap-1">
                {currencies.map((c) => (
                  <span
                    key={c.label}
                    className="inline-flex items-center rounded-sm bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    {c.label} {c.total.toFixed(0)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )
      },
      className: "w-[100px] sm:w-[140px] text-right whitespace-nowrap",
    },
    {
      header: t("Date"),
      cell: (sale) =>
        sale.date_time
          ? formatDate(sale.date_time)
          : "-",
      className: "w-[120px] hidden sm:table-cell",
    },
    {
      header: t("Actions"),
      className: "w-auto sm:w-[140px] text-right",
      cell: (sale) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDetailSale(sale)}
            title={t("View details")}
          >
            <Eye />
          </Button>
          {isAdmin && (
            <Button variant="ghost" size="sm" onClick={() => onEdit(sale)}>
              <Pencil />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => setDeleteId(sale._id)}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ]

  const lineItemColumns: ColumnDef<SaleLineItemRow>[] = [
    {
      header: t("Invoice"),
      cell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-medium">{row.sale.invoiceNumber || "-"}</span>
          {row.sale.einvoice ? (
            <button type="button" onClick={() => onReceipt(row.sale._id)}>
              <EInvoiceBadge status={row.sale.einvoice.status} />
            </button>
          ) : null}
        </div>
      ),
      className: "w-[72px] sm:w-[120px]",
    },
    {
      header: t("Product"),
      cell: (row) => {
        const name = getProductName(row.item)
        const image = getProductImage(row.item)
        return (
          <div className="flex w-full items-start gap-2">
            {image && <ProductImageCell image={image} altName={name} />}
            <div className="flex w-full min-w-0 flex-col">
              <span className="text-sm leading-tight break-words whitespace-normal">
                {name}
              </span>
            </div>
          </div>
        )
      },
      className:
        "max-w-[100px] sm:max-w-[180px] !whitespace-normal align-top break-words",
    },
    {
      header: t("Remarks"),
      cell: (row) => row.sale.remarks || "-",
      className: "hidden sm:table-cell",
    },
    {
      header: t("Sales person"),
      cell: (row) => row.sale.salesName || "-",
      className: "hidden sm:table-cell",
    },
    {
      header: t("Store"),
      cell: (row) => getStoreName(row.sale.store),
      className: "hidden md:table-cell",
    },
    {
      header: t("Qty"),
      cell: (row) => row.item.quantity,
      className: "hidden w-[60px] text-right sm:table-cell",
    },
    {
      header: t("Total"),
      cell: (row) => {
        const currencies = getItemCurrencies(row.item)
        const converted = getItemConvertedTotal(
          row.item,
          displayCurrency,
          rates
        )
        return (
          <div className="text-right">
            <div className="font-medium">
              {getCurrencySymbol(displayCurrency)}
              {converted.toFixed(2)}
            </div>
            {currencies.length > 0 && (
              <div className="mt-0.5 flex justify-end gap-1">
                {currencies.map((c) => (
                  <span
                    key={c.label}
                    className="inline-flex items-center rounded-sm bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    {c.label} {c.total.toFixed(0)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )
      },
      className: "w-[100px] sm:w-[140px] text-right whitespace-nowrap",
    },
    {
      header: t("Date"),
      cell: (row) =>
        row.sale.date_time
          ? formatDate(row.sale.date_time)
          : "-",
      className: "w-[120px] hidden sm:table-cell",
    },
    {
      header: t("Actions"),
      className: "w-auto sm:w-[140px] text-right",
      cell: (row) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDetailSale(row.sale)}
            title={t("View details")}
          >
            <Eye />
          </Button>
          {isAdmin && (
            <Button variant="ghost" size="sm" onClick={() => onEdit(row.sale)}>
              <Pencil />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => setDeleteId(row.sale._id)}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="page-fill-body gap-4">
      {remove.error ? (
        <p className="text-sm text-destructive" role="alert">
          {remove.error.message}
        </p>
      ) : null}
      {isLineItemView ? (
        <DataTable
          data={pagedLineItems ?? []}
          columns={lineItemColumns}
          keyExtractor={(row) => row._id}
          loading={isLoading ?? false}
          emptyMessage={t("No sales match these filters")}
          fixedHeader
          mobileRow={({ sale, item }) =>
            mobileRow(
              sale,
              [item],
              getItemConvertedTotal(item, displayCurrency, rates),
              getItemCurrencies(item)
            )
          }
          mobileGroup={({ sale }) => dayGroup(sale)}
        />
      ) : (
        <DataTable
          data={pagedSales}
          columns={saleColumns}
          keyExtractor={(sale) => sale._id}
          loading={isLoading ?? false}
          emptyMessage={t("No sales to show")}
          fixedHeader
          mobileRow={(sale) =>
            mobileRow(
              sale,
              sale.items,
              getConvertedTotal(sale, displayCurrency, rates),
              getSaleCurrencies(sale)
            )
          }
          mobileGroup={dayGroup}
        />
      )}

      {isMobile && currentPage < pageCount ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => setPage(currentPage + 1)}
        >
          {t("Show more")}
          <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">
            {t("{0} left", rowCount - lastRow)}
          </span>
        </Button>
      ) : null}

      {rowCount > 0 && !isMobile && (
        <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>
            {t("Showing {0}–{1} of {2}", firstRow, lastRow, rowCount)}
          </span>
          <div className="flex items-center gap-2">
            <span className="mr-1">
              {t("Page {0} of {1}", currentPage, pageCount)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1 || isLoading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              {t("Previous")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage >= pageCount || isLoading}
              onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
            >
              {t("Next")}
            </Button>
          </div>
        </div>
      )}

      {/* Sale Detail Dialog */}
      <Dialog open={!!detailSale} onOpenChange={() => setDetailSale(null)}>
        <DialogContent className="max-h-[90vh] max-w-[700px] overflow-auto">
          {detailSale && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {t("Sale {0}", detailSale.invoiceNumber)}
                </DialogTitle>
                <DialogDescription>
                  {detailSale.date_time
                    ? `${formatDay(detailSale.date_time)}, ${formatTime(detailSale.date_time)}`
                    : "—"}
                </DialogDescription>
              </DialogHeader>

              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">{t("Store")}</dt>
                  <dd className="font-medium">
                    {getStoreName(detailSale.store)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("Sales person")}</dt>
                  <dd className="font-medium">{detailSale.salesName || "—"}</dd>
                </div>
                {detailSale.remarks && (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">{t("Remarks")}</dt>
                    <dd className="font-medium">{detailSale.remarks}</dd>
                  </div>
                )}
              </dl>

              <div>
                <h3 className="pb-2 text-sm font-medium">
                  {plural(getTotalItems(detailSale), "item")}
                </h3>
                <ul>
                  {detailSale.items.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-center gap-3 border-t border-border py-3 text-sm"
                    >
                      <ProductImageCell
                        image={getProductImage(item)}
                        altName={getShortName(item)}
                      />
                      <span className="min-w-0 flex-1 font-medium">
                        {getProductName(item)}
                        {item.quantity > 1 ? (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            × {item.quantity}
                          </span>
                        ) : null}
                      </span>
                      <span className="flex shrink-0 flex-col items-end font-mono text-[13px] text-subtle-foreground tabular-nums">
                        {getItemCurrencies(item).map((paid) => (
                          <span key={paid.label}>
                            {formatAmount(paid.total)}{" "}
                            {CURRENCY_NAMES[paid.label]}
                          </span>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="flex items-baseline justify-between border-t border-border pt-3">
                  <span className="text-sm">{t("Total")}</span>
                  <span className="font-mono text-xl font-medium tabular-nums">
                    {money(
                      getConvertedTotal(detailSale, displayCurrency, rates)
                    )}
                  </span>
                </p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete this sale?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("This action permanently deletes this sale record.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteId(null)}>
              {t("Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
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
