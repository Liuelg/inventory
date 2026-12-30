import { NUMBER_CELL } from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table"
import type { ReportBreakdownItem } from "../types"
import type { CurrencyCode } from "@/features/currency/types"

function formatProductLabel(name: string, price?: number): string {
  if (price != null && !Number.isNaN(price)) {
    return `${name} (${price.toFixed(2)})`
  }
  return name
}

type Props = {
  data: ReportBreakdownItem[]
  currency: CurrencyCode
}

const label = ({ product }: ReportBreakdownItem) =>
  formatProductLabel(product.name, product.price)

const columns: ColumnDef<ReportBreakdownItem>[] = [
  {
    header: "Product",
    value: label,
    cell: (item) => <span className="font-medium">{label(item)}</span>,
  },
  {
    header: "Code",
    value: (item) => item.product.code,
    cell: (item) => item.product.code || "–",
    className: "whitespace-nowrap",
  },
  {
    header: "Quantity",
    value: (item) => item.quantity,
    cell: (item) => item.quantity,
    className: NUMBER_CELL,
  },
]

export function ReportBreakdownTable({ data }: Props) {
  return (
    <DataTable
      name="report-products"
      data={[...data].sort((a, b) =>
        a.product.name.localeCompare(b.product.name)
      )}
      columns={columns}
      keyExtractor={({ product }) => `${product._id}-${product.price ?? 0}`}
      search="Search name or code"
      emptyMessage="No products in these dates"
      fixedHeader
    />
  )
}
