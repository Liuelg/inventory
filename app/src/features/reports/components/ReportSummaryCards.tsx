import { Stats } from "@/components/erp"
import { money } from "@/lib/erp-format"
import type { ReportSummary } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { getCurrencySymbol } from "@/features/sales/components/CurrencySelector"
import { t } from "@/lib/i18n"

type Props = {
  summary: ReportSummary
  currency: CurrencyCode
}

export function ReportSummaryCards({ summary, currency }: Props) {
  return (
    <Stats
      items={[
        {
          label: t("Records"),
          value: summary.totalRecords.toLocaleString("en-US"),
        },
        {
          label: t("Items"),
          value: summary.totalItems.toLocaleString("en-US"),
        },
        {
          label: t("Total value"),
          value: `${getCurrencySymbol(currency)}${money(summary.totalValue)}`,
        },
      ]}
    />
  )
}
