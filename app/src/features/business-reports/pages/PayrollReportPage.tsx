import { useState } from "react"
import { FileSpreadsheet } from "lucide-react"
import { FilterSelect, NUMBER_CELL, PageHeader } from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { usePayrollRuns } from "@/features/payroll/hooks"
import type { PayTotals } from "@/features/payroll/types"
import { time } from "@/lib/utils"
import { exportSheets, formatPeriod, money, today } from "@/lib/erp-format"

type Row = PayTotals & { label: string; period?: string }

const amount = (header: string, get: (row: Row) => number) => ({
  header,
  value: get,
  className: NUMBER_CELL,
  cell: (row: Row) => (
    <span className={get(row) === 0 ? "text-muted-foreground" : undefined}>
      {money(get(row))}
    </span>
  ),
})

const columns: ColumnDef<Row>[] = [
  {
    header: "Month",
    value: (r) => time(r.period),
    cell: (r) => <span className="font-medium">{r.label}</span>,
  },
  amount("Gross pay", (r) => r.gross),
  amount("Income tax", (r) => r.tax),
  amount("Employee pension", (r) => r.employeePension),
  amount("Company pension", (r) => r.employerPension),
  amount("Advances", (r) => r.advance),
  amount("Net pay", (r) => r.net),
  amount("Company cost", (r) => r.cost),
]

export function PayrollReportPage() {
  const { data: runs = [], isLoading, error, refetch } = usePayrollRuns()
  const thisYear = today().slice(0, 4)
  const [year, setYear] = useState(thisYear)
  const years = [
    ...new Set([thisYear, ...runs.map((r) => r.period.slice(0, 4))]),
  ].sort((a, b) => b.localeCompare(a))

  const months: Row[] = runs
    .filter((r) => r.status !== "draft" && r.period.startsWith(year))
    .reverse()
    .map((r) => ({
      ...r.totals,
      period: r.period,
      label: formatPeriod(r.period),
    }))
  const total = (key: keyof PayTotals) =>
    months.reduce((sum, row) => sum + row[key], 0)
  const footer: Row = {
    label: "Total",
    employees: 0,
    gross: total("gross"),
    tax: total("tax"),
    employeePension: total("employeePension"),
    employerPension: total("employerPension"),
    advance: total("advance"),
    otherDeduction: total("otherDeduction"),
    net: total("net"),
    cost: total("cost"),
  }

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title="Payroll report"
        description="Approved and paid payrolls, in birr"
      >
        <FilterSelect
          label="Year"
          className="w-24"
          value={year}
          onChange={setYear}
          options={years.map((y) => ({ value: y, label: y }))}
        />
        <Button
          variant="outline"
          disabled={months.length === 0}
          onClick={() =>
            exportSheets(`payroll_${year}.xlsx`, {
              Payroll: [...months, footer].map((r) => ({
                Month: r.label,
                Gross: r.gross,
                "Income tax": r.tax,
                "Employee pension": r.employeePension,
                "Company pension": r.employerPension,
                Advances: r.advance,
                "Net pay": r.net,
                "Company cost": r.cost,
              })),
            })
          }
        >
          <FileSpreadsheet data-icon="inline-start" strokeWidth={1.5} />
          Excel
        </Button>
      </PageHeader>
      <DataTable
        data={months}
        columns={columns}
        keyExtractor={(r) => r.label}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        footer={footer}
        pageSize={false}
        emptyMessage={`No approved payroll in ${year}`}
        pinFirst
      />
    </div>
  )
}
