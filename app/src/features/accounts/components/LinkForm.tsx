import { useState } from "react"
import { FormDialog } from "@/components/erp"
import type { Employee } from "@/features/hr/types"
import { useLinkAccount, useEmployeesWithoutAccount } from "../hooks"
import type { AccountUser, AssignableRole } from "../types"
import { AccountDetails, EmployeeSelect } from "./EmployeeChoice"
import { t } from "@/lib/i18n"

const same = (a?: string, b?: string) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase()

/** HR's details count; the account only fills in what HR doesn't have. */
function combine(employee: Employee, account: AccountUser): Employee {
  return {
    ...employee,
    phone: employee.phone || account.phone,
    email: employee.email || account.email,
    ...(employee.role
      ? {}
      : {
          role: account.role as AssignableRole,
          store: typeof account.store === "object" ? account.store : undefined,
        }),
  }
}

/** For accounts from before HR: says which employee they belong to. */
export function LinkForm({
  account,
  onClose,
}: {
  account: AccountUser
  onClose: () => void
}) {
  const choice = useEmployeesWithoutAccount()
  const link = useLinkAccount()
  const [chosenId, setChosenId] = useState("")
  const suggested = choice.available.find(
    (e) =>
      same(e.email, account.email) ||
      same(e.phone, account.phone) ||
      same(e.name, account.name)
  )
  // The list reports "" by itself while it loads, which is not a choice
  const employeeId = chosenId || suggested?._id || ""
  const employee = choice.available.find((e) => e._id === employeeId)

  return (
    <FormDialog
      title={t("Link {0} to an employee", account.name)}
      submitLabel={t("Link")}
      onSubmit={async () => {
        if (choice.error) throw choice.error
        if (!employee) throw new Error(t("Choose an employee"))
        await link.mutateAsync({ id: account._id, employee: employee._id })
      }}
      onClose={onClose}
    >
      <p className="text-sm text-muted-foreground">
        {t(
          "The password and history stay. The name, role and contact details come from HR from now on."
        )}
      </p>
      <EmployeeSelect
        choice={choice}
        value={employeeId}
        onChange={setChosenId}
      />
      {employee ? (
        <AccountDetails employee={combine(employee, account)} />
      ) : null}
    </FormDialog>
  )
}
