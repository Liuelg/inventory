import { useId, useState } from "react"
import { Field, FormDialog, SelectField } from "@/components/erp"
import { IS_DEMO } from "@/lib/demo"
import { checkFileSize, MAX_FILE_MB } from "@/lib/files"
import { today } from "@/lib/erp-format"
import { financeApi } from "../api"
import { useRefreshFinance } from "../hooks"
import {
  PAYMENT_LABELS,
  type EntryKind,
  type FinanceEntry,
  type PaymentMethod,
} from "../types"
import { t } from "@/lib/i18n"

// Suggestions only: any other category can be typed
const CATEGORIES: Record<EntryKind, string[]> = {
  expense: [
    "Rent",
    "Stock purchases",
    "Electricity and water",
    "Transport",
    "Internet and phone",
    "Taxes and fees",
    "Repairs",
    "Marketing",
    "Office supplies",
  ],
  income: ["Services", "Rent received", "Interest", "Investment by the owner"],
}

export function EntryForm({
  entry,
  onClose,
}: {
  entry?: FinanceEntry
  onClose: () => void
}) {
  const refresh = useRefreshFinance()
  const listId = useId()
  const [kind, setKind] = useState<EntryKind>(entry?.kind ?? "expense")
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    entry?.paymentMethod ?? "cash"
  )
  const [form, setForm] = useState({
    date: entry?.date ?? today(),
    amount: entry ? String(entry.amount) : "",
    category: entry?.category ?? "",
    description: entry?.description ?? "",
    party: entry?.party ?? "",
    reference: entry?.reference ?? "",
  })
  const [receipt, setReceipt] = useState<File>()
  const asksReceipt = kind === "expense" && !IS_DEMO
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
  })

  return (
    <FormDialog
      title={entry ? t("Edit entry") : t("Add expense or income")}
      onSubmit={async () => {
        if (asksReceipt && receipt) checkFileSize(receipt)
        await financeApi.saveEntry(
          { ...form, amount: Number(form.amount), kind, paymentMethod },
          entry?._id,
          asksReceipt ? receipt : undefined
        )
        await refresh()
      }}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label={t("Type")}
          value={kind}
          onChange={(v) => setKind(v as EntryKind)}
          options={[
            { value: "expense", label: t("Expense") },
            { value: "income", label: t("Income") },
          ]}
        />
        <Field label={t("Date")} type="date" required {...bind("date")} />
        <Field
          label={t("Amount (birr)")}
          type="number"
          min="0.01"
          step="0.01"
          required
          {...bind("amount")}
        />
        <SelectField
          label={t("Paid by")}
          value={paymentMethod}
          onChange={(v) => setPaymentMethod(v as PaymentMethod)}
          options={Object.entries(PAYMENT_LABELS).map(([value, label]) => ({
            value,
            label,
          }))}
        />
      </div>
      <Field
        label={t("Category")}
        required
        list={listId}
        placeholder={t("Choose or type one")}
        {...bind("category")}
      />
      <datalist id={listId}>
        {CATEGORIES[kind].map((name) => (
          <option key={name} value={name} label={t(name)} />
        ))}
      </datalist>
      <Field
        label={kind === "expense" ? t("Paid to") : t("Received from")}
        {...bind("party")}
      />
      <Field label={t("Description")} {...bind("description")} />
      {asksReceipt ? (
        <Field
          label={entry?.receipt ? t("Replace the receipt") : t("Receipt")}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          // Expenses from before receipts were asked for can be edited without
          required={!entry?.receipt && entry?.kind !== "expense"}
          hint={
            entry?.receipt
              ? t("Now: {0}", entry.receipt.name)
              : t("A photo or PDF, up to {0} MB", MAX_FILE_MB)
          }
          onChange={(e) => setReceipt(e.target.files?.[0])}
        />
      ) : null}
      <Field
        label={kind === "expense" ? t("Receipt number") : t("Reference number")}
        {...bind("reference")}
      />
    </FormDialog>
  )
}
