import { useState } from "react"
import { Plus, X } from "lucide-react"
import {
  Field,
  FormDialog,
  FormSection,
  SelectField,
  SwitchField,
} from "@/components/erp"
import { Button } from "@/components/ui/button"
import { ROLE_LABELS } from "@/features/accounts/types"
import { useAuthSession } from "@/hooks/use-auth-session"
import { money, today } from "@/lib/erp-format"
import { hrApi } from "../api"
import { DOCUMENT_ACCEPT, DOCUMENT_HINT, uploadDocuments } from "../documents"
import { useDepartments, useRefreshHr, useStoreNames } from "../hooks"
import {
  CONTRACT_LABELS,
  type ContractType,
  type Employee,
  type EmployeeDetail,
} from "../types"
import { t } from "@/lib/i18n"

const NONE = "none"
const ROLES = ["sales", "stock", "hr", "finance"]

function toForm(employee?: Employee) {
  return {
    name: employee?.name ?? "",
    employeeNo: employee?.employeeNo ?? "",
    gender: employee?.gender ?? NONE,
    phone: employee?.phone ?? "",
    email: employee?.email ?? "",
    address: employee?.address ?? "",
    emergencyContact: employee?.emergencyContact ?? "",
    department: employee?.department?._id ?? NONE,
    position: employee?.position ?? "",
    contractType: employee?.contractType ?? ("permanent" as ContractType),
    startDate: employee?.startDate ?? today(),
    contractEnd: employee?.contractEnd ?? "",
    status: employee?.status ?? ("active" as Employee["status"]),
    endDate: employee?.endDate ?? "",
    role: (employee?.role ?? NONE) as string,
    store: employee?.store?._id ?? "",
    baseSalary: employee ? String(employee.baseSalary) : "",
    hasPension: employee?.hasPension ?? true,
    tin: employee?.tin ?? "",
    pensionNo: employee?.pensionNo ?? "",
    bankName: employee?.bankName ?? "",
    bankAccount: employee?.bankAccount ?? "",
  }
}

export function EmployeeForm({
  employee,
  onClose,
}: {
  employee?: EmployeeDetail
  onClose: () => void
}) {
  const { data: departments = [] } = useDepartments()
  const { data: stores = [] } = useStoreNames()
  const { data: session } = useAuthSession()
  const hasAccount = !!employee?.hasAccount
  const canSetRole = !hasAccount || session?.role === "admin"
  const refresh = useRefreshHr()
  const [form, setForm] = useState(() => toForm(employee))
  const [allowances, setAllowances] = useState(() =>
    (employee?.allowances ?? []).map((a) => ({
      ...a,
      amount: String(a.amount),
    }))
  )

  const [contracts, setContracts] = useState<File[]>([])
  // Set once a new employee is saved, so trying a refused file again
  // doesn't add the same person twice
  const [savedId, setSavedId] = useState(employee?._id)

  type Form = typeof form
  const set =
    <K extends keyof Form>(key: K) =>
    (value: Form[K]) =>
      setForm((prev) => ({ ...prev, [key]: value }))
  const text = (key: keyof Form) => ({
    value: String(form[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
  })
  const setAllowance = (
    index: number,
    change: Partial<(typeof allowances)[number]>
  ) =>
    setAllowances((prev) =>
      prev.map((a, i) => (i === index ? { ...a, ...change } : a))
    )

  async function save() {
    if (form.role === "sales" && !form.store)
      throw new Error(t("Choose a store"))
    const saved = await hrApi.saveEmployee(
      {
        ...form,
        // Emptied fields are sent as "", which clears them
        gender: (form.gender === NONE ? "" : form.gender) as Employee["gender"],
        department: form.department === NONE ? "" : form.department,
        role: form.role === NONE ? "" : form.role,
        store: form.role === "sales" ? form.store : "",
        baseSalary: Number(form.baseSalary),
        allowances: allowances.map((a) => ({
          ...a,
          amount: Number(a.amount),
        })),
      },
      savedId
    )
    if (contracts.length > 0) {
      setSavedId(saved._id)
      set("employeeNo")(saved.employeeNo)
      try {
        await uploadDocuments(saved._id, contracts)
      } catch (err) {
        await refresh()
        throw new Error(
          t(
            "The employee is saved, but not the contract. {0}",
            (err as Error).message
          )
        )
      }
    }
    await refresh()
  }

  return (
    <FormDialog
      wide
      title={employee ? t("Edit employee") : t("Add employee")}
      submitLabel={employee ? t("Save") : t("Add employee")}
      onSubmit={save}
      onClose={onClose}
    >
      <div className="flex flex-col">
        <FormSection
          title={t("Person")}
          summary={[form.name, form.phone].filter(Boolean).join(", ")}
        >
          <Field label={t("Full name")} required autoFocus {...text("name")} />
          <Field
            label={t("Employee number")}
            placeholder={employee ? undefined : t("Given automatically")}
            required={!!employee}
            {...text("employeeNo")}
          />
          <Field label={t("Phone")} type="tel" {...text("phone")} />
          <Field label={t("Email")} type="email" {...text("email")} />
          <SelectField
            label={t("Gender")}
            value={form.gender}
            onChange={(v) => set("gender")(v as Form["gender"])}
            options={[
              { value: NONE, label: t("Not set") },
              { value: "female", label: t("Female") },
              { value: "male", label: t("Male") },
            ]}
          />
          <Field label={t("Address")} {...text("address")} />
          <Field
            label={t("Emergency contact")}
            placeholder={t("Name and phone")}
            className="sm:col-span-2"
            {...text("emergencyContact")}
          />
        </FormSection>

        <FormSection
          title={t("Job and contract")}
          defaultOpen={!employee}
          summary={[
            form.position,
            departments.find((d) => d._id === form.department)?.name,
          ]
            .filter(Boolean)
            .join(", ")}
        >
          <SelectField
            label={t("Department")}
            value={form.department}
            onChange={set("department")}
            options={[
              { value: NONE, label: t("No department") },
              ...departments.map((d) => ({ value: d._id, label: d.name })),
            ]}
          />
          <Field label={t("Position")} {...text("position")} />
          <SelectField
            label={t("Contract")}
            value={form.contractType}
            onChange={(v) => set("contractType")(v as ContractType)}
            options={Object.entries(CONTRACT_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <Field
            label={t("Contract ends")}
            type="date"
            hint={t("Leave empty if it has no end")}
            {...text("contractEnd")}
          />
          <Field
            label={t("Start date")}
            type="date"
            required
            {...text("startDate")}
          />
          {employee ? null : (
            <Field
              label={t("Signed contract")}
              type="file"
              multiple
              accept={DOCUMENT_ACCEPT}
              hint={DOCUMENT_HINT}
              onChange={(e) => setContracts([...(e.target.files ?? [])])}
            />
          )}
          {employee ? (
            <SelectField
              label={t("Status")}
              value={form.status}
              onChange={(v) => set("status")(v as Employee["status"])}
              options={[
                { value: "active", label: t("Working here") },
                { value: "left", label: t("Left the company") },
              ]}
            />
          ) : null}
          {form.status === "left" ? (
            <Field
              label={t("Last working day")}
              type="date"
              hint={t(
                "If they have an account, it is switched off when you save"
              )}
              required
              {...text("endDate")}
            />
          ) : null}
        </FormSection>

        <FormSection
          title={t("Account")}
          defaultOpen={!employee}
          summary={ROLE_LABELS[form.role] ?? t("Doesn't sign in")}
        >
          {canSetRole ? (
            <>
              <SelectField
                label={t("Role")}
                value={form.role}
                onChange={set("role")}
                options={[
                  // An account can't be left without one
                  ...(hasAccount && employee?.role
                    ? []
                    : [{ value: NONE, label: t("None, doesn't sign in") }]),
                  ...ROLES.map((value) => ({
                    value,
                    label: ROLE_LABELS[value],
                  })),
                ]}
              />
              {form.role === "sales" ? (
                <SelectField
                  label={t("Store")}
                  placeholder={t("Choose a store")}
                  value={form.store}
                  onChange={set("store")}
                  options={stores.map((s) => ({ value: s._id, label: s.name }))}
                />
              ) : null}
              <p className="text-xs text-muted-foreground sm:col-span-2">
                {hasAccount
                  ? t("Their account gets the new role when you save")
                  : t("What they can use once an admin adds their account")}
              </p>
            </>
          ) : (
            <Field
              label={t("Role")}
              disabled
              hint={t("They have an account, so only an admin can change this")}
              value={ROLE_LABELS[form.role] ?? t("None")}
            />
          )}
        </FormSection>

        <FormSection
          title={t("Pay")}
          defaultOpen={!employee}
          summary={
            form.baseSalary
              ? t("{0} birr", money(Number(form.baseSalary)))
              : undefined
          }
        >
          <Field
            label={t("Monthly salary (birr)")}
            type="number"
            min="0"
            step="0.01"
            required
            {...text("baseSalary")}
          />
          <div className="flex items-end pb-1.5">
            <SwitchField
              label={t("Pays pension")}
              checked={form.hasPension}
              onChange={set("hasPension")}
            />
          </div>
          <div className="grid gap-3 sm:col-span-2">
            {allowances.map((allowance, index) => (
              <div key={index} className="flex flex-wrap items-end gap-3">
                <Field
                  label={t("Allowance")}
                  required
                  className="min-w-32 flex-1"
                  value={allowance.name}
                  onChange={(e) =>
                    setAllowance(index, { name: e.target.value })
                  }
                />
                <Field
                  label={t("Birr a month")}
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  className="w-32"
                  value={allowance.amount}
                  onChange={(e) =>
                    setAllowance(index, { amount: e.target.value })
                  }
                />
                <div className="pb-1.5">
                  <SwitchField
                    label={t("Taxed")}
                    checked={allowance.taxable}
                    onChange={(taxable) => setAllowance(index, { taxable })}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("Remove {0}", allowance.name || "allowance")}
                  onClick={() =>
                    setAllowances((prev) => prev.filter((_, i) => i !== index))
                  }
                >
                  <X />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="justify-self-start"
              onClick={() =>
                setAllowances((prev) => [
                  ...prev,
                  { name: "", amount: "", taxable: true },
                ])
              }
            >
              <Plus data-icon="inline-start" />
              {t("Add allowance")}
            </Button>
          </div>
          <Field label={t("Bank")} {...text("bankName")} />
          <Field label={t("Bank account")} {...text("bankAccount")} />
          <Field label={t("Tax number (TIN)")} {...text("tin")} />
          <Field label={t("Pension number")} {...text("pensionNo")} />
        </FormSection>
      </div>
    </FormDialog>
  )
}
