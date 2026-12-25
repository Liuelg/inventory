import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ReportSummary } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { getCurrencySymbol } from "@/features/sales/components/CurrencySelector"

type Props = {
  summary: ReportSummary
  currency: CurrencyCode
}

export function ReportSummaryCards({ summary, currency }: Props) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-normal text-subtle-foreground">Records</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="font-mono text-[28px] leading-tight font-medium tabular-nums">{summary.totalRecords}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-normal text-subtle-foreground">Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="font-mono text-[28px] leading-tight font-medium tabular-nums">{summary.totalItems}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-normal text-subtle-foreground">Total value</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="font-mono text-[28px] leading-tight font-medium tabular-nums">
            {getCurrencySymbol(currency)}{summary.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
