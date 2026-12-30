import { useState, type ReactNode } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Plus } from "lucide-react"
import {
  BackLink,
  ConfirmDialog,
  ErrorText,
  Field,
  FormDialog,
  PageHeader,
  PANEL,
  SelectField,
} from "@/components/erp"
import { StatusLabel } from "@/components/StatusLabel"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { formatDay, money, today } from "@/lib/erp-format"
import { hrApi } from "../api"
import { ROLE_LABELS } from "@/features/accounts/types"
import { EmployeeDocuments } from "../components/EmployeeDocuments"
import { EmployeeForm } from "../components/EmployeeForm"
import { useEmployee, useRefreshHr } from "../hooks"
import { useNamePage } from "@/lib/page-name"
import {
  CONTRACT_LABELS,
  RECORD_LABELS,
  type EmployeeRecord,
  type RecordType,
} from "../types"

function Details({
  title,
  rows,
}: {
  title: string
  rows: [label: string, value: ReactNode][]
}) {
  return (
    <section className="p-5 @3xl:col-span-4 @3xl:not-first:pl-1">
      <h2 className="text-base font-medium">{title}</h2>
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words">{value || "–"}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function RecordForm({ id, onClose }: { id: string; onClose: () => void }) {
  const refresh = useRefreshHr()
  const [type, setType] = useState<RecordType>("note")
  const [date, setDate] = useState(today())
  const [note, setNote] = useState("")
  return (
    <FormDialog
      title="Add record"
      onSubmit={async () => {
        await hrApi.addRecord(id, { type, date, note })
        await refresh()
      }}
      onClose={onClose}
    >
      <SelectField
        label="Type"
        value={type}
        onChange={(v) => setType(v as RecordType)}
        options={Object.entries(RECORD_LABELS).map(([value, label]) => ({
          value,
          label,
        }))}
      />
      <Field
        label="Date"
        type="date"
        required
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <Field
        label="What happened"
        required
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
    </FormDialog>
  )
}

export function EmployeePage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const refresh = useRefreshHr()
  const { data: employee, error } = useEmployee(id)
  useNamePage(employee?.name)
  const [open, setOpen] = useState<"edit" | "delete" | "record" | null>(null)
  const [removing, setRemoving] = useState<EmployeeRecord | null>(null)
  const close = () => setOpen(null)

  if (!employee) {
    return error ? (
      <ErrorText>{error.message}</ErrorText>
    ) : (
      <Skeleton className="h-64 w-full" />
    )
  }

  const records = [...employee.records].sort((a, b) =>
    b.date.localeCompare(a.date)
  )

  return (
    <div className="page-grid gap-y-5">
      <BackLink to="/hr/employees">Employees</BackLink>
      <PageHeader
        title={employee.name}
        description={
          <span className="flex flex-wrap gap-x-4">
            {[
              employee.position,
              employee.department?.name,
              employee.employeeNo,
            ].map((part) => (part ? <span key={part}>{part}</span> : null))}
          </span>
        }
      >
        <Button variant="outline" onClick={() => setOpen("delete")}>
          Delete
        </Button>
        <Button onClick={() => setOpen("edit")}>Edit</Button>
      </PageHeader>

      <div
        className={cn(
          PANEL,
          "page-row divide-y divide-border @3xl:divide-x @3xl:divide-y-0"
        )}
      >
        <Details
          title="Job and contract"
          rows={[
            [
              "Status",
              <StatusLabel
                tone={employee.status === "active" ? "positive" : "neutral"}
              >
                {employee.status === "active"
                  ? "Working here"
                  : `Left on ${formatDay(employee.endDate)}`}
              </StatusLabel>,
            ],
            ["Contract", CONTRACT_LABELS[employee.contractType]],
            ["Started", formatDay(employee.startDate)],
            [
              "Contract ends",
              employee.contractEnd
                ? formatDay(employee.contractEnd)
                : "No end date",
            ],
            [
              "Role",
              employee.role
                ? [ROLE_LABELS[employee.role], employee.store?.name]
                    .filter(Boolean)
                    .join(", ")
                : "None, doesn't sign in",
            ],
          ]}
        />
        <Details
          title="Pay"
          rows={[
            ["Salary", `${money(employee.baseSalary)} birr`],
            ...employee.allowances.map((a): [string, ReactNode] => [
              a.name,
              `${money(a.amount)} birr${a.taxable ? "" : ", not taxed"}`,
            ]),
            ["Pension", employee.hasPension ? "Yes" : "No"],
            [
              "Bank",
              [employee.bankName, employee.bankAccount]
                .filter(Boolean)
                .join(" "),
            ],
            ["TIN", employee.tin],
            ["Pension no.", employee.pensionNo],
          ]}
        />
        <Details
          title="Contact"
          rows={[
            ["Phone", employee.phone],
            ["Email", employee.email],
            ["Address", employee.address],
            ["Emergency", employee.emergencyContact],
          ]}
        />
      </div>

      <EmployeeDocuments employeeId={id} />

      <section className={cn(PANEL, "page-row")}>
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <h2 className="text-base font-medium">Records</h2>
          <Button size="sm" variant="outline" onClick={() => setOpen("record")}>
            <Plus data-icon="inline-start" />
            Add record
          </Button>
        </div>
        {records.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-muted-foreground">
            Promotions, warnings, leave and training go here
          </p>
        ) : (
          <ul className="page-row divide-y divide-border border-t border-border">
            {records.map((record) => (
              <li
                key={record._id}
                className="page-row items-start px-5 py-3 text-sm"
              >
                <div className="col-span-4 @2xl:col-span-3 @5xl:col-span-2">
                  <p>{formatDay(record.date)}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {RECORD_LABELS[record.type]}
                  </p>
                </div>
                <div className="col-span-5 @2xl:col-span-7 @5xl:col-span-8">
                  <p className="break-words">{record.note}</p>
                  {record.createdBy ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Added by {record.createdBy}
                    </p>
                  ) : null}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="col-span-3 justify-self-end @2xl:col-span-2"
                  onClick={() => setRemoving(record)}
                >
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {open === "edit" ? (
        <EmployeeForm employee={employee} onClose={close} />
      ) : null}
      {open === "record" ? <RecordForm id={id} onClose={close} /> : null}
      {open === "delete" ? (
        <ConfirmDialog
          title={`Delete ${employee.name}?`}
          description="This removes the employee, their records and their contract documents for good. If they stopped working here, edit them and set the status to left instead."
          confirmLabel="Delete"
          destructive
          onConfirm={async () => {
            await hrApi.deleteEmployee(id)
            navigate("/hr/employees", { replace: true })
            await refresh()
          }}
          onClose={close}
        />
      ) : null}
      {removing ? (
        <ConfirmDialog
          title="Delete this record?"
          description={removing.note}
          confirmLabel="Delete"
          destructive
          onConfirm={async () => {
            await hrApi.deleteRecord(id, removing._id)
            await refresh()
          }}
          onClose={() => setRemoving(null)}
        />
      ) : null}
    </div>
  )
}
