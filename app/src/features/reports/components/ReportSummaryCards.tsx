import { StatGrid } from "@/components/StatGrid"
import type { CurrencyCode } from "@/features/currency/types"
import { getCurrencySymbol } from "@/features/sales/components/CurrencySelector"
import { formatAmount } from "@/lib/format"
import type { ReportSummary } from "../types"

type Props = {
  summary: ReportSummary
  currency: CurrencyCode
}

export function ReportSummaryCards({ summary, currency }: Props) {
  return (
    <StatGrid
      items={[
        {
          label: "Total value",
          value: `${getCurrencySymbol(currency)}${formatAmount(summary.totalValue)}`,
        },
        { label: "Records", value: formatAmount(summary.totalRecords) },
        { label: "Items", value: formatAmount(summary.totalItems) },
      ]}
    />
  )
}
