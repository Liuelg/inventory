import { ErrorText, NUMBER_CELL } from "@/components/erp"
import { useState, type ReactNode } from "react"
import type { RowAction } from "@/components/row-actions"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { DeleteDialog, Details, ProductLines } from "@/components/inventory"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { ReceiptText, Eye, Pencil, Trash2 } from "lucide-react"
import { useDeleteSale } from "../hooks"
import { EInvoiceBadge } from "@/features/einvoices/components/EInvoiceBadge"
import { useAuthSession } from "@/hooks/use-auth-session"
import { ProductImageCell } from "@/components/ProductImageCell"
import { formatMoment, money } from "@/lib/erp-format"
import { cn, time } from "@/lib/utils"
import { getCurrencySymbol } from "./CurrencySelector"
import { formatVariantLabel } from "@/features/products/utils"
import type { Sale, SaleItem, SaleLineItemRow } from "../types"
import type { CurrencyCode, CurrencyRates } from "@/features/currency/types"
import type { MobileRow } from "@/components/MobileList"
import { formatAmount, formatDay, formatTime } from "@/lib/format"
import { t } from "@/lib/i18n"

function getStoreName(store: Sale["store"]) {
  if (!store) return "–"
  if (typeof store === "string") return store
  return store.name || store._id || "–"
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

/** The name alone: a phone row already shows the price */
function getShortName(item?: SaleItem): string {
  return typeof item?.item_id === "object" && item.item_id !== null
    ? item.item_id.name
    : t("Unknown")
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

function getItemPriceBreakdown(item: SaleItem): string {
  return (
    getItemCurrencies(item)
      .map(
        ({ label, total }) =>
          `${total.toLocaleString("en-US")} ${PAID_IN[label]}`
      )
      .join(" + ") || "–"
  )
}

/** The total, and under it what was really paid if that says more. */
function Total({
  amount,
  currency,
  paid,
}: {
  amount: number
  currency: CurrencyCode
  paid: { label: string; total: number }[]
}) {
  const says =
    paid.length > 1 ||
    (paid.length === 1 && paid[0].label !== currency.toUpperCase())
  return (
    <>
      {getCurrencySymbol(currency)}
      {money(amount)}
      {says
        ? paid.map(({ label, total }) => (
            <span
              key={label}
              className="block font-sans text-xs text-muted-foreground"
            >
              {total.toLocaleString("en-US", { maximumFractionDigits: 0 })}{" "}
              {PAID_IN[label]}
            </span>
          ))
        : null}
    </>
  )
}

/** Under the products, until the screen has room for a column of its own. */
function Remark({ children }: { children?: string }) {
  if (!children) return null
  return (
    <li className="text-xs break-words text-muted-foreground 2xl:hidden">
      {children}
    </li>
  )
}

const PAID_IN: Record<string, string> = {
  EUR: "EUR",
  USD: "USD",
  BIRR: t("Birr"),
  VISA: t("USD Visa"),
  GBP: "GBP",
}

interface SalesTableProps {
  /** The filters, beside the search */
  toolbar: ReactNode
  sales: Sale[]
  lineItems?: SaleLineItemRow[]
  isLoading?: boolean
  error?: Error | null
  onRetry?: () => unknown
  /** Changes with the filters */
  filterKey: string
  isFiltered: boolean
  onEdit: (sale: Sale) => void
  onReceipt: (saleId: string) => void
  displayCurrency: CurrencyCode
  rates: CurrencyRates
}

export function SalesTable({
  toolbar,
  sales,
  lineItems,
  isLoading,
  error,
  onRetry,
  filterKey,
  isFiltered,
  onEdit,
  onReceipt,
  displayCurrency,
  rates,
}: SalesTableProps) {
  const remove = useDeleteSale()
  const { data: user } = useAuthSession()
  const isAdmin = user?.role === "admin"
  const [deleting, setDeleting] = useState<Sale | null>(null)
  const [detailSale, setDetailSale] = useState<Sale | null>(null)

  const saleColumns: ColumnDef<Sale>[] = [
    {
      header: t("Invoice"),
      value: (sale) => sale.invoiceNumber,
      cell: (sale) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-medium">{sale.invoiceNumber || "–"}</span>
          {sale.einvoice ? (
            <button
              type="button"
              className="rounded-sm outline-none hover:underline hover:underline-offset-3 focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => onReceipt(sale._id)}
            >
              <EInvoiceBadge status={sale.einvoice.status} />
            </button>
          ) : null}
        </div>
      ),
      className: "whitespace-nowrap",
    },
    {
      header: t("Products"),
      value: (sale) => sale.items.map(getProductName).join(", "),
      cell: (sale) => {
        const image = sale.items.map(getProductImage).find(Boolean)
        return (
          <div className="flex items-center gap-3">
            {image ? (
              <ProductImageCell
                image={image}
                altName={getProductName(sale.items[0])}
              />
            ) : null}
            <ul className="min-w-0">
              {sale.items.map((item, i) => (
                <li key={i} className="break-words">
                  {getProductName(item)}
                </li>
              ))}
              <Remark>{sale.remarks}</Remark>
            </ul>
          </div>
        )
      },
      className: "min-w-36 !whitespace-normal lg:min-w-44",
    },
    {
      header: t("Remarks"),
      value: (sale) => sale.remarks,
      cell: (sale) => sale.remarks || "–",
      className: "hidden 2xl:table-cell",
    },
    {
      header: t("Sales person"),
      value: (sale) => sale.salesName,
      cell: (sale) => sale.salesName || "–",
      className: "hidden sm:table-cell",
    },
    {
      header: t("Store"),
      value: (sale) => getStoreName(sale.store),
      cell: (sale) => getStoreName(sale.store),
      className: "hidden md:table-cell",
    },
    {
      header: t("Quantity"),
      value: getTotalItems,
      cell: (sale) => getTotalItems(sale),
      className: cn(NUMBER_CELL, "hidden sm:table-cell"),
    },
    {
      header: t("Total"),
      value: (sale) => getConvertedTotal(sale, displayCurrency, rates),
      cell: (sale) => {
        const currencies = getSaleCurrencies(sale)
        const converted = getConvertedTotal(sale, displayCurrency, rates)
        return (
          <Total
            amount={converted}
            currency={displayCurrency}
            paid={currencies}
          />
        )
      },
      className: NUMBER_CELL,
    },
    {
      header: t("Date"),
      value: (sale) => time(sale.date_time),
      cell: (sale) => formatMoment(sale.date_time),
      className: "hidden whitespace-nowrap sm:table-cell",
    },
  ]

  const lineItemColumns: ColumnDef<SaleLineItemRow>[] = [
    {
      header: t("Invoice"),
      value: (row) => row.sale.invoiceNumber,
      cell: (row) => (
        <div className="flex flex-col items-start gap-1">
          <span className="font-medium">{row.sale.invoiceNumber || "–"}</span>
          {row.sale.einvoice ? (
            <button
              type="button"
              className="rounded-sm outline-none hover:underline hover:underline-offset-3 focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => onReceipt(row.sale._id)}
            >
              <EInvoiceBadge status={row.sale.einvoice.status} />
            </button>
          ) : null}
        </div>
      ),
      className: "whitespace-nowrap",
    },
    {
      header: t("Product"),
      value: (row) => getProductName(row.item),
      cell: (row) => {
        const name = getProductName(row.item)
        const image = getProductImage(row.item)
        return (
          <div className="flex items-center gap-3">
            {image ? <ProductImageCell image={image} altName={name} /> : null}
            <ul className="min-w-0">
              <li className="break-words">{name}</li>
              <Remark>{row.sale.remarks}</Remark>
            </ul>
          </div>
        )
      },
      className: "min-w-36 !whitespace-normal lg:min-w-44",
    },
    {
      header: t("Remarks"),
      value: (row) => row.sale.remarks,
      cell: (row) => row.sale.remarks || "–",
      className: "hidden 2xl:table-cell",
    },
    {
      header: t("Sales person"),
      value: (row) => row.sale.salesName,
      cell: (row) => row.sale.salesName || "–",
      className: "hidden sm:table-cell",
    },
    {
      header: t("Store"),
      value: (row) => getStoreName(row.sale.store),
      cell: (row) => getStoreName(row.sale.store),
      className: "hidden md:table-cell",
    },
    {
      header: t("Qty"),
      value: (row) => row.item.quantity,
      cell: (row) => row.item.quantity,
      className: cn(NUMBER_CELL, "hidden sm:table-cell"),
    },
    {
      header: t("Total"),
      value: (row) => getItemConvertedTotal(row.item, displayCurrency, rates),
      cell: (row) => {
        const currencies = getItemCurrencies(row.item)
        const converted = getItemConvertedTotal(
          row.item,
          displayCurrency,
          rates
        )
        return (
          <Total
            amount={converted}
            currency={displayCurrency}
            paid={currencies}
          />
        )
      },
      className: NUMBER_CELL,
    },
    {
      header: t("Date"),
      value: (row) => time(row.sale.date_time),
      cell: (row) => formatMoment(row.sale.date_time),
      className: "hidden whitespace-nowrap sm:table-cell",
    },
  ]

  const receiptAction = (sale: Sale): RowAction[] =>
    sale.einvoice
      ? [
          {
            label: t("Tax receipt"),
            icon: ReceiptText,
            onSelect: () => onReceipt(sale._id),
          },
        ]
      : []

  const saleActions = (sale: Sale): RowAction[] => [
    {
      label: t("View details"),
      icon: Eye,
      onSelect: () => setDetailSale(sale),
    },
    ...(isAdmin
      ? [{ label: t("Edit"), icon: Pencil, onSelect: () => onEdit(sale) }]
      : []),
    {
      label: t("Delete"),
      icon: Trash2,
      destructive: true,
      onSelect: () => setDeleting(sale),
    },
  ]

  // The day's whole total, also when only part of the day is on screen
  const dayTotals = new Map<string, number>()
  const addToDay = (sale: Sale, amount: number) => {
    const day = new Date(sale.date_time).toDateString()
    dayTotals.set(day, (dayTotals.get(day) ?? 0) + amount)
  }
  if (lineItems) {
    for (const { sale, item } of lineItems)
      addToDay(sale, getItemConvertedTotal(item, displayCurrency, rates))
  } else {
    for (const sale of sales)
      addToDay(sale, getConvertedTotal(sale, displayCurrency, rates))
  }

  const inCurrency = (amount: number) =>
    `${getCurrencySymbol(displayCurrency)}${money(amount)}`

  const dayGroup = (sale: Sale) => {
    const day = new Date(sale.date_time).toDateString()
    return {
      key: day,
      label: formatDay(sale.date_time),
      note: inCurrency(dayTotals.get(day) ?? 0),
    }
  }

  const mobileRow = (
    sale: Sale,
    items: SaleItem[],
    total: number,
    paid: { label: string; total: number }[]
  ): MobileRow => ({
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
    value: inCurrency(total),
    // What the customer handed over, when that isn't the currency on display
    note:
      paid.length === 1 && paid[0].label === displayCurrency.toUpperCase()
        ? undefined
        : paid
            .map((p) => `${formatAmount(p.total)} ${PAID_IN[p.label]}`)
            .join(" + "),
    onPress: () => setDetailSale(sale),
  })

  const shared = {
    loading: isLoading,
    error,
    onRetry,
    filterKey,
    toolbar,
    search: t("Search invoice, product or person"),
    pageSize: 10,
    emptyMessage: isFiltered
      ? t("No sales match these filters")
      : t("No sales yet. Add the first one."),
    fixedHeader: true,
  }

  return (
    <div className="page-fill-body gap-4">
      <ErrorText>{remove.error?.message}</ErrorText>
      {lineItems ? (
        <DataTable
          {...shared}
          data={lineItems}
          columns={lineItemColumns}
          actions={(row) => saleActions(row.sale)}
          menuActions={(row) => receiptAction(row.sale)}
          mobileRow={({ sale, item }) =>
            mobileRow(
              sale,
              [item],
              getItemConvertedTotal(item, displayCurrency, rates),
              getItemCurrencies(item)
            )
          }
          mobileGroup={({ sale }) => dayGroup(sale)}
          rowName={(row) => row.sale.invoiceNumber}
          keyExtractor={(row) => row._id}
        />
      ) : (
        <DataTable
          {...shared}
          data={sales}
          columns={saleColumns}
          actions={saleActions}
          menuActions={receiptAction}
          mobileRow={(sale) =>
            mobileRow(
              sale,
              sale.items,
              getConvertedTotal(sale, displayCurrency, rates),
              getSaleCurrencies(sale)
            )
          }
          mobileGroup={dayGroup}
          rowName={(sale) => sale.invoiceNumber}
          keyExtractor={(sale) => sale._id}
        />
      )}

      <Dialog open={!!detailSale} onOpenChange={() => setDetailSale(null)}>
        <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-lg">
          {detailSale && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {t("Sale {0}", detailSale.invoiceNumber)}
                </DialogTitle>
                <DialogDescription>
                  {formatMoment(detailSale.date_time, true)}
                </DialogDescription>
              </DialogHeader>
              <Details
                items={[
                  { label: t("Store"), value: getStoreName(detailSale.store) },
                  {
                    label: t("Sales person"),
                    value: detailSale.salesName || "–",
                  },
                  {
                    label: t("Items"),
                    value: String(getTotalItems(detailSale)),
                  },
                  {
                    label: t("Total"),
                    value: (
                      <span className="font-sans text-[13px] tabular-nums">
                        {getCurrencySymbol(displayCurrency)}
                        {money(
                          getConvertedTotal(detailSale, displayCurrency, rates)
                        )}
                      </span>
                    ),
                  },
                  {
                    label: t("Remarks"),
                    value: detailSale.remarks,
                    wide: true,
                  },
                ]}
              />
              <ProductLines
                items={detailSale.items.map((item) => ({
                  name: getProductName(item),
                  image: getProductImage(item),
                  note: t("Quantity {0}", item.quantity),
                  amount: getItemPriceBreakdown(item),
                }))}
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      {deleting ? (
        <DeleteDialog
          title={t("Delete sale {0}?", deleting.invoiceNumber)}
          description={t("The sale is deleted for good. This can't be undone.")}
          onConfirm={() => remove.mutate(deleting._id)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
