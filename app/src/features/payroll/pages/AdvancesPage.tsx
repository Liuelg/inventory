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
      title="Add advance"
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
        label="Employee"
        value={employee}
        onChange={setEmployee}
        options={employees
          .filter((e) => e.status === "active")
          .map((e) => ({ value: e._id, label: `${e.name} (${e.employeeNo})` }))}
      />
      <Field
        label="Date"
        type="date"
        required
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <Field
        label="Amount (birr)"
        type="number"
        min="0.01"
        step="0.01"
        required
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <Field
        label="Repay each month (birr)"
        type="number"
        min="0.01"
        step="0.01"
        hint="Leave empty to take it all back from the next payroll"
        value={monthly}
        onChange={(e) => setMonthly(e.target.value)}
      />
      <Field
        label="Note"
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
      header: "Employee",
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
      header: "Date",
      value: (a) => time(a.date),
      cell: (a) => formatDay(a.date),
    },
    {
      header: "Amount (birr)",
      value: (a) => a.amount,
      cell: (a) => money(a.amount),
      className: NUMBER_CELL,
    },
    {
      header: "Each month",
      value: (a) => a.monthlyRepayment,
      cell: (a) => money(a.monthlyRepayment),
      className: NUMBER_CELL,
    },
    {
      header: "Still owed",
      value: (a) => a.amount - a.repaid,
      cell: (a) => money(a.amount - a.repaid),
      className: NUMBER_CELL,
    },
    {
      header: "Status",
      value: (a) => (a.repaid >= a.amount ? "Repaid" : "Open"),
      cell: (a) =>
        a.repaid >= a.amount ? (
          <StatusLabel tone="positive">Repaid</StatusLabel>
        ) : (
          <StatusLabel tone="pending">Open</StatusLabel>
        ),
    },
  ]

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title="Advances"
        description={isLoading ? "Loading" : `${money(owed)} birr still owed`}
      >
        <Button onClick={() => setAdding(true)}>
          <Plus data-icon="inline-start" />
          Add advance
        </Button>
      </PageHeader>
      <DataTable
        data={advances}
        columns={columns}
        actions={(a) =>
          a.repaid === 0
            ? [
                {
                  label: "Delete",
                  icon: Trash2,
                  destructive: true,
                  onSelect: () => setDeleting(a),
                },
              ]
            : []
        }
        rowName={(a) => a.employee?.name}
        keyExtractor={(a) => a._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search="Search employee or note"
        pinFirst
        emptyMessage="No advances yet"
      />
      {adding ? <AdvanceForm onClose={() => setAdding(false)} /> : null}
      {deleting ? (
        <ConfirmDialog
          title="Delete this advance?"
          description={`${money(deleting.amount)} birr to ${deleting.employee?.name ?? "an employee"}. Recalculate any draft payroll afterwards.`}
          confirmLabel="Delete"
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
