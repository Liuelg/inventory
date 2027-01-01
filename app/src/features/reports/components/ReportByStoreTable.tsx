import { formatAmount } from "@/lib/format"
import { DataTable, type ColumnDef } from "@/components/Table"
import type { ReportByStoreItem } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { t } from "@/lib/i18n"

type Props = {
  data: ReportByStoreItem[]
  currency: CurrencyCode
}

const columns: ColumnDef<ReportByStoreItem>[] = [
  {
    header: t("Store"),
    value: (item) => item.store.name,
    cell: (item) => <span className="font-medium">{item.store.name}</span>,
  },
  {
    header: t("Records"),
    value: (item) => item.records,
    cell: (item) => item.records,
    className: "text-right",
  },
  {
    header: t("Quantity"),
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
      mobileRow={(item) => ({
        title: item.store.name,
        detail: `${t("Records")} ${formatAmount(item.records)}`,
        value: formatAmount(item.quantity),
      })}
      emptyMessage={t("No stores in these dates")}
    />
  )
}
