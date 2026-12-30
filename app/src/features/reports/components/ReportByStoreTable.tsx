import { DataTable, type ColumnDef } from "@/components/Table"
import type { ReportByStoreItem } from "../types"
import type { CurrencyCode } from "@/features/currency/types"

type Props = {
  data: ReportByStoreItem[]
  currency: CurrencyCode
}

const columns: ColumnDef<ReportByStoreItem>[] = [
  {
    header: "Store",
    value: (item) => item.store.name,
    cell: (item) => <span className="font-medium">{item.store.name}</span>,
  },
  {
    header: "Records",
    value: (item) => item.records,
    cell: (item) => item.records,
    className: "text-right",
  },
  {
    header: "Quantity",
    value: (item) => item.quantity,
    cell: (item) => item.quantity,
    className: "text-right",
  },
]

export function ReportByStoreTable({ data }: Props) {
  return (
    <DataTable
      name="report-stores"
      data={data}
      columns={columns}
      keyExtractor={(item) => item.store._id}
      emptyMessage="No stores in these dates"
    />
  )
}
