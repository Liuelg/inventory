import { StatGrid } from "@/components/StatGrid"
import type { CurrencyCode } from "@/features/currency/types"
import { getCurrencySymbol } from "@/features/sales/components/CurrencySelector"
import { formatAmount } from "@/lib/format"
import type { ReportSummary } from "../types"
import { t } from "@/lib/i18n"

type Props = {
  summary: ReportSummary
  currency: CurrencyCode
}

export function ReportSummaryCards({ summary, currency }: Props) {
  return (
    <StatGrid
      items={[
        {
          label: t("Total value"),
          value: `${getCurrencySymbol(currency)}${formatAmount(summary.totalValue)}`,
        },
        { label: t("Records"), value: formatAmount(summary.totalRecords) },
        { label: t("Items"), value: formatAmount(summary.totalItems) },
      ]}
    />
  )
}
