import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import {
  ConfirmDialog,
  Field,
  FormDialog,
  NUMBER_CELL,
  PageHeader,
  SelectField,
} from "@/components/erp"
import { StatusLabel } from "@/components/StatusLabel"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { useEmployees } from "@/features/hr/hooks"
import { time } from "@/lib/utils"
import { formatDay, money, today } from "@/lib/erp-format"
import { payrollApi } from "../api"
import { useAdvances, useRefreshPayroll } from "../hooks"
import type { SalaryAdvance } from "../types"
import { t } from "@/lib/i18n"

function AdvanceForm({ onClose }: { onClose: () => void }) {
  const refresh = useRefreshPayroll()
  const { data: employees = [] } = useEmployees()
  const [employee, setEmployee] = useState("")
  const [date, setDate] = useState(today())
  const [amount, setAmount] = useState("")
  const [monthly, setMonthly] = useState("")
  const [note, setNote] = useState("")

  return (
    <FormDialog
      title={t("Add advance")}
      onSubmit={async () => {
        await payrollApi.addAdvance({
          employee,
          date,
          amount: Number(amount),
          monthlyRepayment: Number(monthly || amount),
          note,
        })
        await refresh()
      }}
      onClose={onClose}
    >
      <SelectField
        label={t("Employee")}
        value={employee}
        onChange={setEmployee}
        options={employees
          .filter((e) => e.status === "active")
          .map((e) => ({ value: e._id, label: `${e.name} (${e.employeeNo})` }))}
      />
      <Field
        label={t("Date")}
        type="date"
        required
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <Field
        label={t("Amount (birr)")}
        type="number"
        min="0.01"
        step="0.01"
        required
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <Field
        label={t("Repay each month (birr)")}
        type="number"
        min="0.01"
        step="0.01"
        hint={t("Leave empty to take it all back from the next payroll")}
        value={monthly}
        onChange={(e) => setMonthly(e.target.value)}
      />
      <Field
        label={t("Note")}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
    </FormDialog>
  )
}

export function AdvancesPage() {
  const refresh = useRefreshPayroll()
  const { data: advances = [], isLoading, error, refetch } = useAdvances()
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<SalaryAdvance | null>(null)
  const owed = advances.reduce((sum, a) => sum + a.amount - a.repaid, 0)

  const columns: ColumnDef<SalaryAdvance>[] = [
    {
      header: t("Employee"),
      value: (a) => [a.employee?.name, a.note].filter(Boolean).join(" "),
      cell: (a) => (
        <span className="flex flex-col">
          <span className="font-medium">{a.employee?.name ?? "–"}</span>
          {a.note ? (
            <span className="text-xs text-muted-foreground">{a.note}</span>
          ) : null}
        </span>
      ),
    },
    {
      header: t("Date"),
      value: (a) => time(a.date),
      cell: (a) => formatDay(a.date),
    },
    {
      header: t("Amount (birr)"),
      value: (a) => a.amount,
      cell: (a) => money(a.amount),
      className: NUMBER_CELL,
    },
    {
      header: t("Each month"),
      value: (a) => a.monthlyRepayment,
      cell: (a) => money(a.monthlyRepayment),
      className: NUMBER_CELL,
    },
    {
      header: t("Still owed"),
      value: (a) => a.amount - a.repaid,
      cell: (a) => money(a.amount - a.repaid),
      className: NUMBER_CELL,
    },
    {
      header: t("Status"),
      value: (a) => (a.repaid >= a.amount ? t("Repaid") : t("Open")),
      cell: (a) =>
        a.repaid >= a.amount ? (
          <StatusLabel tone="positive">{t("Repaid")}</StatusLabel>
        ) : (
          <StatusLabel tone="pending">{t("Open")}</StatusLabel>
        ),
    },
  ]

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Advances")}
        description={
          isLoading ? t("Loading") : t("{0} birr still owed", money(owed))
        }
      >
        <Button onClick={() => setAdding(true)}>
          <Plus data-icon="inline-start" />
          {t("Add advance")}
        </Button>
      </PageHeader>
      <DataTable
        data={advances}
        columns={columns}
        actions={(a) =>
          a.repaid === 0
            ? [
                {
                  label: t("Delete"),
                  icon: Trash2,
                  destructive: true,
                  onSelect: () => setDeleting(a),
                },
              ]
            : []
        }
        mobileRow={(a) => ({
          title: a.employee?.name ?? "–",
          detail: [
            formatDay(a.date),
            t("{0} each month", money(a.monthlyRepayment)),
            a.note,
          ]
            .filter(Boolean)
            .join(" · "),
          value: money(a.amount),
          note:
            a.repaid >= a.amount
              ? t("Repaid")
              : t("{0} owed", money(a.amount - a.repaid)),
        })}
        rowName={(a) => a.employee?.name}
        keyExtractor={(a) => a._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search employee or note")}
        pinFirst
        emptyMessage={t("No advances yet")}
      />
      {adding ? <AdvanceForm onClose={() => setAdding(false)} /> : null}
      {deleting ? (
        <ConfirmDialog
          title={t("Delete this advance?")}
          description={t(
            "{0} birr to {1}. Recalculate any draft payroll afterwards.",
            money(deleting.amount),
            deleting.employee?.name ?? t("an employee")
          )}
          confirmLabel={t("Delete")}
          destructive
          onConfirm={async () => {
            await payrollApi.deleteAdvance(deleting._id)
            await refresh()
          }}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
