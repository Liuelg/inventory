import { plural } from "@/lib/format"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Plus } from "lucide-react"
import {
  Field,
  FormDialog,
  NUMBER_CELL,
  PageHeader,
  RowLink,
} from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { time } from "@/lib/utils"
import { formatPeriod, money, today } from "@/lib/erp-format"
import { payrollApi } from "../api"
import { PaySplit } from "../components/PaySplit"
import { RunStatusLabel } from "../components/RunStatusLabel"
import { usePayrollRuns, useRefreshPayroll } from "../hooks"
import type { PayrollRunSummary } from "../types"
import { t } from "@/lib/i18n"

const columns: ColumnDef<PayrollRunSummary>[] = [
  {
    header: t("Month"),
    value: (r) => time(r.period),
    cell: (r) => (
      <RowLink to={`/payroll/runs/${r._id}`}>{formatPeriod(r.period)}</RowLink>
    ),
  },
  {
    header: t("Status"),
    value: (r) => ["draft", "approved", "paid"].indexOf(r.status),
    cell: (r) => <RunStatusLabel status={r.status} />,
  },
  {
    header: t("Employees"),
    value: (r) => r.totals.employees,
    cell: (r) => r.totals.employees,
    className: NUMBER_CELL,
  },
  {
    header: t("Gross (birr)"),
    value: (r) => r.totals.gross,
    cell: (r) => money(r.totals.gross),
    className: NUMBER_CELL,
  },
  {
    header: t("Net pay (birr)"),
    value: (r) => r.totals.net,
    cell: (r) => money(r.totals.net),
    className: NUMBER_CELL,
  },
]

export function PayrollRunsPage() {
  const navigate = useNavigate()
  const refresh = useRefreshPayroll()
  const { data: runs = [], isLoading, error, refetch } = usePayrollRuns()
  const [creating, setCreating] = useState(false)
  const [period, setPeriod] = useState(today().slice(0, 7))

  return (
    <div className="page-grid gap-y-5">
      <PageHeader title={t("Monthly payroll")}>
        <Button onClick={() => setCreating(true)}>
          <Plus data-icon="inline-start" />
          {t("New payroll")}
        </Button>
      </PageHeader>
      {runs[0] ? (
        <PaySplit
          title={formatPeriod(runs[0].period)}
          totals={runs[0].totals}
        />
      ) : null}
      <DataTable
        data={runs}
        columns={columns}
        keyExtractor={(r) => r._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage={t(
          "No payroll yet. Add your employees in HR, then create one here."
        )}
        mobileRow={(r) => ({
          title: formatPeriod(r.period),
          detail: plural(r.totals.employees, "employee"),
          value: money(r.totals.net),
          note: <RunStatusLabel status={r.status} />,
        })}
        onRowClick={(r) => navigate(`/payroll/runs/${r._id}`)}
      />
      {creating ? (
        <FormDialog
          title={t("New payroll")}
          submitLabel={t("Create draft")}
          onSubmit={async () => {
            const run = await payrollApi.createRun(period)
            navigate(`/payroll/runs/${run._id}`)
            await refresh()
          }}
          onClose={() => setCreating(false)}
        >
          <Field
            label={t("Month")}
            type="month"
            required
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          />
        </FormDialog>
      ) : null}
    </div>
  )
}
