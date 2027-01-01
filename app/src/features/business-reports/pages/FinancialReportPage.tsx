import { useState } from "react"
import { FileSpreadsheet } from "lucide-react"
import { NUMBER_CELL, PageHeader } from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { RangePicker } from "@/features/finance/components/RangePicker"
import { SummaryNotes } from "@/features/finance/components/SummaryNotes"
import { useFinanceSummary } from "@/features/finance/hooks"
import { thisYear } from "@/features/finance/range"
import type { FinanceSummary } from "@/features/finance/types"
import { time } from "@/lib/utils"
import { exportSheets, formatPeriod, money } from "@/lib/erp-format"
import { t } from "@/lib/i18n"

type Row = FinanceSummary["totals"] & { label: string; period?: string }

const amount = (header: string, key: keyof FinanceSummary["totals"]) => ({
  header,
  value: (row: Row) => row[key],
  className: NUMBER_CELL,
  cell: (row: Row) => (
    <span
      className={
        row[key] === 0
          ? "text-muted-foreground"
          : key === "net" && row.net < 0
            ? "text-destructive"
            : undefined
      }
    >
      {money(row[key])}
    </span>
  ),
})

const columns: ColumnDef<Row>[] = [
  {
    header: t("Month"),
    value: (row) => time(row.period),
    cell: (row) => <span className="font-medium">{row.label}</span>,
  },
  amount(t("Sales"), "sales"),
  amount(t("Other income"), "otherIncome"),
  amount(t("Expenses"), "expenses"),
  amount(t("Payroll"), "payroll"),
  amount(t("Net"), "net"),
]

export function FinancialReportPage() {
  const [range, setRange] = useState(thisYear)
  const { data: summary, isLoading, error, refetch } = useFinanceSummary(range)
  const rows: Row[] = summary
    ? [...summary.months.map((m) => ({ ...m, label: formatPeriod(m.period) }))]
    : []
  const total: Row | undefined = summary && {
    ...summary.totals,
    label: t("Total"),
  }

  function download(data: FinanceSummary) {
    const list = (items: { name: string; amount: number }[]) =>
      items.map(({ name, amount }) => ({ Name: name, Birr: amount }))
    exportSheets(`financial_${range.from}_${range.to}.xlsx`, {
      "By month": [...rows, { ...data.totals, label: t("Total") }].map((r) => ({
        Month: r.label,
        Sales: r.sales,
        "Other income": r.otherIncome,
        Expenses: r.expenses,
        Payroll: r.payroll,
        Net: r.net,
      })),
      Expenses: list(data.expensesByCategory),
      "Sales by store": list(data.salesByStore),
      "Other income": list(data.incomeByCategory),
    })
  }

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Financial report")}
        description={t("Income, expenses and payroll by month, in birr")}
      >
        <Button
          variant="outline"
          disabled={!summary}
          onClick={() => summary && download(summary)}
        >
          <FileSpreadsheet data-icon="inline-start" strokeWidth={1.5} />
          {t("Excel")}
        </Button>
      </PageHeader>
      <RangePicker range={range} onChange={setRange} />
      <DataTable
        data={rows}
        columns={columns}
        mobileRow={(r) => ({
          title: r.label,
          detail: `${t("Income")} ${money(r.sales + r.otherIncome)} · ${t("Expenses")} ${money(r.expenses + r.payroll)}`,
          value: (
            <span className={r.net < 0 ? "text-destructive" : undefined}>
              {money(r.net)}
            </span>
          ),
          note: t("Net"),
        })}
        keyExtractor={(r) => r.label}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        footer={total}
        pageSize={false}
        emptyMessage={t("Nothing in these dates")}
        pinFirst
      />
      {summary ? <SummaryNotes summary={summary} /> : null}
    </div>
  )
}
