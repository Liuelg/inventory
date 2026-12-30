import { useState } from "react"
import { Field, FormDialog } from "@/components/erp"
import { useCreateAccount, useEmployeesWithoutAccount } from "../hooks"
import { AccountDetails, EmployeeSelect } from "./EmployeeChoice"

/** An account is for an employee: who they are and their role come from HR. */
export function AccountForm({ onClose }: { onClose: () => void }) {
  const choice = useEmployeesWithoutAccount()
  const create = useCreateAccount()
  const [employeeId, setEmployeeId] = useState("")
  const [password, setPassword] = useState("")
  const [repeated, setRepeated] = useState("")
  const employee = choice.available.find((e) => e._id === employeeId)

  async function save() {
    if (choice.error) throw choice.error
    if (!employee) throw new Error("Choose an employee")
    if (password !== repeated) throw new Error("The passwords are not the same")
    await create.mutateAsync({ employee: employee._id, password })
  }

  return (
    <FormDialog
      title="Add account"
      submitLabel="Add account"
      onSubmit={save}
      onClose={onClose}
    >
      <EmployeeSelect
        choice={choice}
        value={employeeId}
        onChange={setEmployeeId}
      />
      {employee ? <AccountDetails employee={employee} /> : null}
      <Field
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters"
        minLength={8}
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Field
        label="Repeat password"
        type="password"
        autoComplete="new-password"
        required
        value={repeated}
        onChange={(e) => setRepeated(e.target.value)}
      />
    </FormDialog>
  )
}
