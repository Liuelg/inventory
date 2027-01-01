import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { FileSpreadsheet, Pencil, Printer } from "lucide-react"
import {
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
import { t } from "@/lib/i18n"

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
      header: t("Employee"),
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
    amount(t("Basic"), (l) => l.basic),
    // Allowances, overtime and bonus
    amount(t("Extras"), (l) => l.gross - l.basic),
    amount(t("Gross"), (l) => l.gross),
    amount(t("Tax"), (l) => l.tax),
    amount(t("Pension"), (l) => l.employeePension),
    amount(t("Other"), (l) => l.advance + l.otherDeduction),
    {
      ...amount(t("Net pay"), (l) => l.net),
      className: `${NUMBER_CELL} font-medium`,
    },
  ]

  return (
    <div className="page-grid gap-y-5">
      <PageHeader title={month}>
        {isDraft ? (
          <>
            <Button variant="ghost" onClick={() => setOpen("delete")}>
              {t("Delete")}
            </Button>
            <Button
              variant="outline"
              disabled={refreshing}
              onClick={recalculate}
            >
              {refreshing ? t("Recalculating…") : t("Recalculate")}
            </Button>
            {canApprove ? (
              <Button onClick={() => setOpen("approve")}>{t("Approve")}</Button>
            ) : null}
          </>
        ) : null}
        {run.status === "approved" && canApprove ? (
          <>
            <Button variant="outline" onClick={() => setOpen("reopen")}>
              {t("Reopen")}
            </Button>
            <Button onClick={() => setOpen("pay")}>{t("Mark as paid")}</Button>
          </>
        ) : null}
      </PageHeader>
      <RunSteps run={run} />
      <ErrorText>{refreshError}</ErrorText>
      {isDraft ? (
        <p className="text-sm text-muted-foreground">
          {canApprove
            ? t(
                "Recalculate after changing an employee, an advance or the tax settings."
              )
            : t(
                "Recalculate after changing an employee or an advance. An admin or Finance approves the payroll."
              )}
        </p>
      ) : null}

      <PaySplit totals={totals} settings={run.settings} />

      <div className="page-row items-center">
        <p className="col-span-4 text-sm text-muted-foreground">
          {t("Amounts in birr")}
        </p>
        <div className="col-span-8 flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => exportRun(run)}>
            <FileSpreadsheet data-icon="inline-start" strokeWidth={1.5} />
            {t("Excel")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => printPayslips(run, run.lines, company)}
          >
            <Printer data-icon="inline-start" strokeWidth={1.5} />
            {t("Print payslips")}
          </Button>
        </div>
      </div>
      <DataTable
        data={run.lines}
        columns={columns}
        actions={(l) => [
          ...(isDraft
            ? [
                {
                  label: t("Edit"),
                  icon: Pencil,
                  onSelect: () => setEditing(l),
                },
              ]
            : []),
          {
            label: t("Print payslip"),
            icon: Printer,
            onSelect: () => printPayslips(run, [l], company),
          },
        ]}
        mobileRow={(l) => ({
          title: l.name,
          detail: [l.employeeNo, l.department].filter(Boolean).join(" · "),
          value: money(l.net),
          note: t("Gross {0}", money(l.gross)),
          onPress: isDraft ? () => setEditing(l) : undefined,
        })}
        rowName={(l) => l.name}
        keyExtractor={(l) => l.employee}
        search={t("Search employee or number")}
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
          title={t("Approve the payroll for {0}?", month)}
          description={t(
            "{0} birr to {1} employees. The figures are locked and advances are marked as repaid. You can reopen it until it is paid.",
            money(totals.net),
            totals.employees
          )}
          confirmLabel={t("Approve")}
          onConfirm={async () => {
            await payrollApi.approveRun(run)
            await refresh()
          }}
          onClose={close}
        />
      ) : null}
      {open === "reopen" ? (
        <ConfirmDialog
          title={t("Reopen this payroll?")}
          description={t(
            "It becomes a draft again and the advances it took are given back."
          )}
          confirmLabel={t("Reopen")}
          onConfirm={async () => {
            await payrollApi.reopenRun(id)
            await refresh()
          }}
          onClose={close}
        />
      ) : null}
      {open === "delete" ? (
        <ConfirmDialog
          title={t("Delete this draft?")}
          description={t(
            "Overtime, bonuses and deductions typed in for this month are lost."
          )}
          confirmLabel={t("Delete")}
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
          title={t("Mark as paid")}
          submitLabel={t("Mark as paid")}
          onSubmit={async () => {
            await payrollApi.payRun(id, paidOn)
            await refresh()
          }}
          onClose={close}
        >
          <Field
            label={t("Paid on")}
            type="date"
            required
            hint={t(
              "This only records it. Send the money from your bank yourself. It can't be reopened afterwards."
            )}
            value={paidOn}
            onChange={(e) => setPaidOn(e.target.value)}
          />
        </FormDialog>
      ) : null}
    </div>
  )
}
