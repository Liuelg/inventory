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
import { Eye, Pencil, Trash2 } from "lucide-react"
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
  return "Unknown"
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
  BIRR: "birr",
  VISA: "USD Visa",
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
      header: "Invoice",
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
      header: "Products",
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
      header: "Remarks",
      value: (sale) => sale.remarks,
      cell: (sale) => sale.remarks || "–",
      className: "hidden 2xl:table-cell",
    },
    {
      header: "Sales person",
      value: (sale) => sale.salesName,
      cell: (sale) => sale.salesName || "–",
      className: "hidden sm:table-cell",
    },
    {
      header: "Store",
      value: (sale) => getStoreName(sale.store),
      cell: (sale) => getStoreName(sale.store),
      className: "hidden md:table-cell",
    },
    {
      header: "Items",
      value: getTotalItems,
      cell: (sale) => getTotalItems(sale),
      className: cn(NUMBER_CELL, "hidden sm:table-cell"),
    },
    {
      header: "Total",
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
      header: "Date",
      value: (sale) => time(sale.date_time),
      cell: (sale) => formatMoment(sale.date_time),
      className: "hidden whitespace-nowrap sm:table-cell",
    },
  ]

  const lineItemColumns: ColumnDef<SaleLineItemRow>[] = [
    {
      header: "Invoice",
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
      header: "Product",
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
      header: "Remarks",
      value: (row) => row.sale.remarks,
      cell: (row) => row.sale.remarks || "–",
      className: "hidden 2xl:table-cell",
    },
    {
      header: "Sales person",
      value: (row) => row.sale.salesName,
      cell: (row) => row.sale.salesName || "–",
      className: "hidden sm:table-cell",
    },
    {
      header: "Store",
      value: (row) => getStoreName(row.sale.store),
      cell: (row) => getStoreName(row.sale.store),
      className: "hidden md:table-cell",
    },
    {
      header: "Qty",
      value: (row) => row.item.quantity,
      cell: (row) => row.item.quantity,
      className: cn(NUMBER_CELL, "hidden sm:table-cell"),
    },
    {
      header: "Total",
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
      header: "Date",
      value: (row) => time(row.sale.date_time),
      cell: (row) => formatMoment(row.sale.date_time),
      className: "hidden whitespace-nowrap sm:table-cell",
    },
  ]

  const saleActions = (sale: Sale): RowAction[] => [
    { label: "View details", icon: Eye, onSelect: () => setDetailSale(sale) },
    ...(isAdmin
      ? [{ label: "Edit", icon: Pencil, onSelect: () => onEdit(sale) }]
      : []),
    {
      label: "Delete",
      icon: Trash2,
      destructive: true,
      onSelect: () => setDeleting(sale),
    },
  ]

  const shared = {
    loading: isLoading,
    error,
    onRetry,
    filterKey,
    toolbar,
    search: "Search invoice, product or person",
    pageSize: 10,
    emptyMessage: isFiltered
      ? "No sales match these filters"
      : "No sales yet. Add the first one.",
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
          rowName={(row) => row.sale.invoiceNumber}
          keyExtractor={(row) => row._id}
        />
      ) : (
        <DataTable
          {...shared}
          data={sales}
          columns={saleColumns}
          actions={saleActions}
          rowName={(sale) => sale.invoiceNumber}
          keyExtractor={(sale) => sale._id}
        />
      )}

      <Dialog open={!!detailSale} onOpenChange={() => setDetailSale(null)}>
        <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-lg">
          {detailSale && (
            <>
              <DialogHeader>
                <DialogTitle>Sale {detailSale.invoiceNumber}</DialogTitle>
                <DialogDescription>
                  {formatMoment(detailSale.date_time, true)}
                </DialogDescription>
              </DialogHeader>
              <Details
                items={[
                  { label: "Store", value: getStoreName(detailSale.store) },
                  { label: "Sales person", value: detailSale.salesName || "–" },
                  { label: "Items", value: String(getTotalItems(detailSale)) },
                  {
                    label: "Total",
                    value: (
                      <span className="font-sans text-[13px] tabular-nums">
                        {getCurrencySymbol(displayCurrency)}
                        {money(
                          getConvertedTotal(detailSale, displayCurrency, rates)
                        )}
                      </span>
                    ),
                  },
                  { label: "Remarks", value: detailSale.remarks, wide: true },
                ]}
              />
              <ProductLines
                items={detailSale.items.map((item) => ({
                  name: getProductName(item),
                  image: getProductImage(item),
                  note: `Quantity ${item.quantity}`,
                  amount: getItemPriceBreakdown(item),
                }))}
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      {deleting ? (
        <DeleteDialog
          title={`Delete sale ${deleting.invoiceNumber}?`}
          description="The sale is deleted for good. This can't be undone."
          onConfirm={() => remove.mutate(deleting._id)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
