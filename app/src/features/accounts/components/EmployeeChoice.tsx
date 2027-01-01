import { Link } from "react-router-dom"
import { SelectField } from "@/components/erp"
import type { Employee } from "@/features/hr/types"
import type { useEmployeesWithoutAccount } from "../hooks"
import { ROLE_LABELS } from "../types"
import { t } from "@/lib/i18n"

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
          ? t("Every employee already has an account. ")
          : t("There are no employees yet. ")}
        <Link to="/hr/employees" className={LINK}>
          {t("Add an employee in HR")}
        </Link>
      </p>
    )
  }
  return (
    <SelectField
      label={t("Employee")}
      placeholder={isLoaded ? t("Choose an employee") : t("Loading")}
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
    employee.phone || employee.email ? null : t("a phone number or email"),
    employee.role ? null : t("a role"),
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
          [t("Role"), role],
          [t("Phone"), employee.phone],
          [t("Email"), employee.email],
        ].map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words">{value || "–"}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">
        {missing.length > 0
          ? t("They need {0} first. ", missing.join(t(" and ")))
          : t("They sign in with the phone number or email. ")}
        <Link to={`/hr/employees/${employee._id}`} className={LINK}>
          {missing.length > 0 ? t("Add in HR") : t("Change in HR")}
        </Link>
      </p>
    </div>
  )
}
