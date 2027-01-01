import { useState } from "react"
import { Field, FormDialog } from "@/components/erp"
import { payrollApi } from "../api"
import { useRefreshPayroll } from "../hooks"
import type { PayLine } from "../types"
import { t } from "@/lib/i18n"

export function PayLineForm({
  runId,
  line,
  onClose,
}: {
  runId: string
  line: PayLine
  onClose: () => void
}) {
  const refresh = useRefreshPayroll()
  const [form, setForm] = useState({
    unpaidDays: String(line.unpaidDays),
    overtime: String(line.overtime),
    bonus: String(line.bonus),
    otherDeduction: String(line.otherDeduction),
    advance: line.advanceOverride === null ? "" : String(line.advanceOverride),
    note: line.note ?? "",
  })
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
  })
  const amount = { type: "number", min: "0", step: "0.01" }

  return (
    <FormDialog
      title={line.name}
      onSubmit={async () => {
        await payrollApi.updateLine(runId, line.employee, {
          unpaidDays: Number(form.unpaidDays),
          overtime: Number(form.overtime),
          bonus: Number(form.bonus),
          otherDeduction: Number(form.otherDeduction),
          advanceOverride: form.advance === "" ? null : Number(form.advance),
          note: form.note,
        })
        await refresh()
      }}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t("Unpaid days")}
          {...amount}
          step="0.5"
          {...bind("unpaidDays")}
        />
        <Field label={t("Overtime (birr)")} {...amount} {...bind("overtime")} />
        <Field label={t("Bonus (birr)")} {...amount} {...bind("bonus")} />
        <Field
          label={t("Other deduction (birr)")}
          {...amount}
          {...bind("otherDeduction")}
        />
      </div>
      <Field
        label={t("Advance to take back (birr)")}
        hint={t(
          "Leave empty to use the monthly repayment agreed for the advance"
        )}
        {...amount}
        {...bind("advance")}
      />
      <Field label={t("Note on the payslip")} {...bind("note")} />
    </FormDialog>
  )
}
