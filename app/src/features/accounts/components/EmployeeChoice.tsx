import { Link } from "react-router-dom"
import { SelectField } from "@/components/erp"
import type { Employee } from "@/features/hr/types"
import type { useEmployeesWithoutAccount } from "../hooks"
import { ROLE_LABELS } from "../types"

const LINK =
  "rounded-sm text-foreground underline underline-offset-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"

type Choice = ReturnType<typeof useEmployeesWithoutAccount>

export function EmployeeSelect({
  choice: { available, hasEmployees, isLoaded },
  value,
  onChange,
}: {
  choice: Choice
  value: string
  onChange: (id: string) => void
}) {
  if (isLoaded && available.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {hasEmployees
          ? "Every employee already has an account. "
          : "There are no employees yet. "}
        <Link to="/hr/employees" className={LINK}>
          Add an employee in HR
        </Link>
      </p>
    )
  }
  return (
    <SelectField
      label="Employee"
      placeholder={isLoaded ? "Choose an employee" : "Loading"}
      value={value}
      onChange={onChange}
      options={available.map((e) => ({
        value: e._id,
        label: `${e.name} (${e.employeeNo})`,
      }))}
    />
  )
}

/** What the account will use, all of it from the employee. */
export function AccountDetails({ employee }: { employee: Employee }) {
  const missing = [
    employee.phone || employee.email ? null : "a phone number or email",
    employee.role ? null : "a role",
  ].filter(Boolean)
  const role = employee.role
    ? [ROLE_LABELS[employee.role], employee.store?.name]
        .filter(Boolean)
        .join(", ")
    : undefined

  return (
    <div className="rounded-lg bg-muted px-3 py-2.5 text-sm">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1">
        {[
          ["Role", role],
          ["Phone", employee.phone],
          ["Email", employee.email],
        ].map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words">{value || "–"}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">
        {missing.length > 0
          ? `They need ${missing.join(" and ")} first. `
          : "They sign in with the phone number or email. "}
        <Link to={`/hr/employees/${employee._id}`} className={LINK}>
          {missing.length > 0 ? "Add in HR" : "Change in HR"}
        </Link>
      </p>
    </div>
  )
}
