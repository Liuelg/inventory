import { NUMBER_CELL } from "@/components/erp"
import { formatMoment } from "@/lib/erp-format"
import { DataTable, type ColumnDef } from "@/components/Table"
import { time } from "@/lib/utils"
import type { ReportTransaction, ReportTransactionItem } from "../types"
import type { CurrencyCode } from "@/features/currency/types"

function formatProductLabel(name: string, price?: number): string {
  if (price != null && !Number.isNaN(price)) {
    return `${name} (${price.toFixed(2)})`
  }
  return name
}

function formatPayment(item: ReportTransactionItem) {
  return [
    item.eur && `€${item.eur}`,
    item.usd && `$${item.usd}`,
    item.birr && `Br${item.birr}`,
    item.visa && `Visa $${item.visa}`,
    item.gbp && `£${item.gbp}`,
  ]
    .filter(Boolean)
    .join(" + ")
}

type Props = {
  data: ReportTransaction[]
  currency: CurrencyCode
}

/** One product of one sale */
type Row = { key: string; sale: ReportTransaction; item: ReportTransactionItem }

const label = ({ item }: Row) =>
  formatProductLabel(item.product.name, item.product.price)

const columns: ColumnDef<Row>[] = [
  {
    header: "Invoice",
    value: (r) => r.sale.invoiceNumber,
    cell: (r) => <span className="font-medium">{r.sale.invoiceNumber}</span>,
  },
  {
    header: "Date",
    value: (r) => time(r.sale.date),
    cell: (r) => formatMoment(r.sale.date),
  },
  { header: "Product", value: label, cell: label },
  {
    header: "Code",
    value: (r) => r.item.product.code,
    cell: (r) => r.item.product.code || "–",
    className: "whitespace-nowrap",
  },
  {
    header: "Quantity",
    value: (r) => r.item.quantity,
    cell: (r) => r.item.quantity,
    className: NUMBER_CELL,
  },
  {
    header: "Payment",
    cell: (r) => formatPayment(r.item) || "–",
    className: NUMBER_CELL,
  },
  {
    header: "Store",
    value: (r) => r.sale.storeName,
    cell: (r) => r.sale.storeName,
  },
  {
    header: "Sales person",
    value: (r) => r.sale.salesName,
    cell: (r) => r.sale.salesName || "–",
  },
  {
    header: "Customer",
    value: (r) => r.sale.customerName,
    cell: (r) => r.sale.customerName || "–",
  },
]

export function ReportTransactionsTable({ data }: Props) {
  const rows = data.flatMap((sale) =>
    sale.items.map((item, i) => ({ key: `${sale._id}-${i}`, sale, item }))
  )
  return (
    <DataTable
      name="report-sales"
      data={rows}
      columns={columns}
      keyExtractor={(r) => r.key}
      search="Search invoice, product or person"
      emptyMessage="No sales in these dates"
      fixedHeader
      pinFirst
    />
  )
}
