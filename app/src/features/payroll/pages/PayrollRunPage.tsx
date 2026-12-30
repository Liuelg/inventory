import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { FileSpreadsheet, Pencil, Printer } from "lucide-react"
import {
  BackLink,
  ConfirmDialog,
  ErrorText,
  Field,
  FormDialog,
  NUMBER_CELL,
  PageHeader,
} from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuthSession } from "@/hooks/use-auth-session"
import { APP_NAME } from "@/lib/demo"
import { exportSheets, formatPeriod, money, today } from "@/lib/erp-format"
import { useNamePage } from "@/lib/page-name"
import { payrollApi } from "../api"
import { PayLineForm } from "../components/PayLineForm"
import { PaySplit } from "../components/PaySplit"
import { RunSteps } from "../components/RunSteps"
import { usePayrollRun, useRefreshPayroll } from "../hooks"
import { printPayslips } from "../payslips"
import type { PayLine, PayrollRun } from "../types"

function exportRun(run: PayrollRun) {
  exportSheets(`payroll_${run.period}.xlsx`, {
    Payroll: run.lines.map((l) => ({
      Number: l.employeeNo,
      Name: l.name,
      Department: l.department ?? "",
      TIN: l.tin ?? "",
      "Pension no.": l.pensionNo ?? "",
      Bank: l.bankName ?? "",
      Account: l.bankAccount ?? "",
      Basic: l.basic,
      "Taxed allowances": l.taxableAllowances,
      "Untaxed allowances": l.otherAllowances,
      Overtime: l.overtime,
      Bonus: l.bonus,
      Gross: l.gross,
      Taxable: l.taxable,
      "Income tax": l.tax,
      "Employee pension": l.employeePension,
      "Employer pension": l.employerPension,
      Advance: l.advance,
      "Other deduction": l.otherDeduction,
      "Net pay": l.net,
    })),
  })
}

export function PayrollRunPage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const refresh = useRefreshPayroll()
  const { data: session } = useAuthSession()
  const { data: run, error } = usePayrollRun(id)
  useNamePage(run && formatPeriod(run.period))
  const [open, setOpen] = useState<
    "approve" | "reopen" | "pay" | "delete" | null
  >(null)
  const [editing, setEditing] = useState<PayLine | null>(null)
  const [paidOn, setPaidOn] = useState(today())
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState<string | null>(null)
  const close = () => setOpen(null)

  if (!run) {
    return error ? (
      <ErrorText>{error.message}</ErrorText>
    ) : (
      <Skeleton className="h-64 w-full" />
    )
  }

  const company = session?.company?.name ?? APP_NAME
  const canApprove = session?.role === "admin" || session?.role === "finance"
  const isDraft = run.status === "draft"
  const { totals } = run
  const month = formatPeriod(run.period)

  async function recalculate() {
    setRefreshing(true)
    setRefreshError(null)
    try {
      await payrollApi.refreshRun(id)
      await refresh()
    } catch (err) {
      setRefreshError((err as Error).message)
    } finally {
      setRefreshing(false)
    }
  }

  const amount = (
    header: string,
    get: (line: PayLine) => number
  ): ColumnDef<PayLine> => ({
    header,
    value: get,
    cell: (l) => money(get(l)),
    className: NUMBER_CELL,
  })

  const columns: ColumnDef<PayLine>[] = [
    {
      header: "Employee",
      value: (l) => [l.name, l.employeeNo].join(" "),
      cell: (l) => (
        <span className="flex flex-col">
          <span className="font-medium">{l.name}</span>
          <span className="text-xs text-muted-foreground">
            {[
              l.employeeNo,
              l.daysEmployed < l.daysInMonth &&
                `${l.daysEmployed} of ${l.daysInMonth} days`,
              l.unpaidDays > 0 && `${l.unpaidDays} unpaid`,
            ]
              .filter(Boolean)
              .join(", ")}
          </span>
        </span>
      ),
    },
    amount("Basic", (l) => l.basic),
    // Allowances, overtime and bonus
    amount("Extras", (l) => l.gross - l.basic),
    amount("Gross", (l) => l.gross),
    amount("Tax", (l) => l.tax),
    amount("Pension", (l) => l.employeePension),
    amount("Other", (l) => l.advance + l.otherDeduction),
    {
      ...amount("Net pay", (l) => l.net),
      className: `${NUMBER_CELL} font-medium`,
    },
  ]

  return (
    <div className="page-grid gap-y-5">
      <BackLink to="/payroll/runs">Monthly payroll</BackLink>
      <PageHeader title={month}>
        {isDraft ? (
          <>
            <Button variant="ghost" onClick={() => setOpen("delete")}>
              Delete
            </Button>
            <Button
              variant="outline"
              disabled={refreshing}
              onClick={recalculate}
            >
              {refreshing ? "Recalculating…" : "Recalculate"}
            </Button>
            {canApprove ? (
              <Button onClick={() => setOpen("approve")}>Approve</Button>
            ) : null}
          </>
        ) : null}
        {run.status === "approved" && canApprove ? (
          <>
            <Button variant="outline" onClick={() => setOpen("reopen")}>
              Reopen
            </Button>
            <Button onClick={() => setOpen("pay")}>Mark as paid</Button>
          </>
        ) : null}
      </PageHeader>
      <RunSteps run={run} />
      <ErrorText>{refreshError}</ErrorText>
      {isDraft ? (
        <p className="text-sm text-muted-foreground">
          {canApprove
            ? "Recalculate after changing an employee, an advance or the tax settings."
            : "Recalculate after changing an employee or an advance. An admin or Finance approves the payroll."}
        </p>
      ) : null}

      <PaySplit totals={totals} settings={run.settings} />

      <div className="page-row items-center">
        <p className="col-span-4 text-sm text-muted-foreground">
          Amounts in birr
        </p>
        <div className="col-span-8 flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => exportRun(run)}>
            <FileSpreadsheet data-icon="inline-start" strokeWidth={1.5} />
            Excel
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => printPayslips(run, run.lines, company)}
          >
            <Printer data-icon="inline-start" strokeWidth={1.5} />
            Print payslips
          </Button>
        </div>
      </div>
      <DataTable
        data={run.lines}
        columns={columns}
        actions={(l) => [
          ...(isDraft
            ? [{ label: "Edit", icon: Pencil, onSelect: () => setEditing(l) }]
            : []),
          {
            label: "Print payslip",
            icon: Printer,
            onSelect: () => printPayslips(run, [l], company),
          },
        ]}
        rowName={(l) => l.name}
        keyExtractor={(l) => l.employee}
        search="Search employee or number"
        pinFirst
      />

      {editing ? (
        <PayLineForm
          runId={id}
          line={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {open === "approve" ? (
        <ConfirmDialog
          title={`Approve the payroll for ${month}?`}
          description={`${money(totals.net)} birr to ${totals.employees} employees. The figures are locked and advances are marked as repaid. You can reopen it until it is paid.`}
          confirmLabel="Approve"
          onConfirm={async () => {
            await payrollApi.approveRun(run)
            await refresh()
          }}
          onClose={close}
        />
      ) : null}
      {open === "reopen" ? (
        <ConfirmDialog
          title="Reopen this payroll?"
          description="It becomes a draft again and the advances it took are given back."
          confirmLabel="Reopen"
          onConfirm={async () => {
            await payrollApi.reopenRun(id)
            await refresh()
          }}
          onClose={close}
        />
      ) : null}
      {open === "delete" ? (
        <ConfirmDialog
          title="Delete this draft?"
          description="Overtime, bonuses and deductions typed in for this month are lost."
          confirmLabel="Delete"
          destructive
          onConfirm={async () => {
            await payrollApi.deleteRun(id)
            navigate("/payroll/runs", { replace: true })
            await refresh()
          }}
          onClose={close}
        />
      ) : null}
      {open === "pay" ? (
        <FormDialog
          title="Mark as paid"
          submitLabel="Mark as paid"
          onSubmit={async () => {
            await payrollApi.payRun(id, paidOn)
            await refresh()
          }}
          onClose={close}
        >
          <Field
            label="Paid on"
            type="date"
            required
            hint="This only records it. Send the money from your bank yourself. It can't be reopened afterwards."
            value={paidOn}
            onChange={(e) => setPaidOn(e.target.value)}
          />
        </FormDialog>
      ) : null}
    </div>
  )
}
