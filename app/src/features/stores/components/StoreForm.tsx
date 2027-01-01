import { ErrorText, Field, SelectField, SwitchField } from "@/components/erp"
import { FormButtons } from "@/components/inventory"
import { cn } from "@/lib/utils"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useCreateStore, useUpdateStore, useTestPedsConnection } from "../hooks"
import type { Store, StorePayload } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { CheckCircle2, XCircle } from "lucide-react"
import { t } from "@/lib/i18n"

interface StoreFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: Store | null
  onSuccess?: () => void
}

const CURRENCY_OPTIONS: { value: CurrencyCode; label: string }[] = [
  { value: "usd", label: t("USD ($)") },
  { value: "birr", label: t("Birr (Br)") },
  { value: "eur", label: t("EUR (€)") },
  { value: "visa", label: t("Visa ($)") },
  { value: "gbp", label: t("GBP (£)") },
]

type StoreFormState = {
  name: string
  code: string
  address: string
  pedsEnabled: boolean
  pedsBaseUrl: string
  pedsPosId: string
  pedsMachineId: string
  pedsUsername: string
  pedsPassword: string
  defaultCurrency: CurrencyCode
}

const initialState: StoreFormState = {
  name: "",
  code: "",
  address: "",
  pedsEnabled: false,
  pedsBaseUrl: "",
  pedsPosId: "",
  pedsMachineId: "",
  pedsUsername: "",
  pedsPassword: "",
  defaultCurrency: "usd",
}

function getManagerName(store: Store): string {
  // Prefer sales person (store staff) over manager_id — same logic as StoreTable
  const sp = store.salesPerson
  if (sp?.name) return sp.name

  const manager = store.manager_id
  if (!manager) return t("Not assigned")
  if (typeof manager === "string") return manager
  return manager.name ?? t("Unknown")
}

function getInitialState(editing?: Store | null): StoreFormState {
  if (!editing) {
    return initialState
  }

  return {
    name: editing.name ?? "",
    code: editing.code ?? "",
    address: editing.address ?? "",
    pedsEnabled: editing.pedsEnabled ?? false,
    pedsBaseUrl: editing.pedsBaseUrl ?? "",
    pedsPosId: editing.pedsPosId ?? "",
    pedsMachineId: editing.pedsMachineId ?? "",
    pedsUsername: editing.pedsUsername ?? "",
    pedsPassword: editing.pedsPassword ?? "",
    defaultCurrency: (editing.defaultCurrency as CurrencyCode) || "usd",
  }
}

function toPayload(form: StoreFormState): StorePayload {
  return {
    name: form.name.trim(),
    code: form.code.trim().toUpperCase(),
    address: form.address.trim(),
    pedsEnabled: form.pedsEnabled,
    pedsBaseUrl: form.pedsBaseUrl.trim() || undefined,
    pedsPosId: form.pedsPosId.trim() || undefined,
    pedsMachineId: form.pedsMachineId.trim() || undefined,
    pedsUsername: form.pedsUsername.trim() || undefined,
    pedsPassword: form.pedsPassword || undefined,
    defaultCurrency: form.defaultCurrency,
  }
}

export function StoreForm({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: StoreFormProps) {
  const [form, setForm] = useState<StoreFormState>(() =>
    getInitialState(editing)
  )
  const create = useCreateStore()
  const update = useUpdateStore()
  const testPeds = useTestPedsConnection()
  const [error, setError] = useState<string | null>(null)
  const [testResult, setTestResult] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)

  function setField<Key extends keyof StoreFormState>(
    key: Key,
    value: StoreFormState[Key]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!form.name.trim() || !form.address.trim()) return

    const payload = toPayload(form)
    if (editing) {
      update.mutate(
        { id: editing._id, payload },
        {
          onSuccess: () => onSuccess?.(),
          onError: (err) => setError(err.message),
        }
      )
      return
    }

    create.mutate(payload, {
      onSuccess: () => onSuccess?.(),
      onError: (err) => setError(err.message),
    })
  }

  function handleTestConnection() {
    if (!editing) return
    setTestResult(null)
    testPeds.mutate(editing._id, {
      onSuccess: (data) => {
        setTestResult({
          type: "success",
          message: data.connected
            ? t("Connected. {0}", data.message)
            : t("PEDS answered, but the connection failed. {0}", data.message),
        })
      },
      onError: (err) => {
        setTestResult({
          type: "error",
          message:
            err.message ||
            t(
              "PEDS could not be reached. Check the address, username and password."
            ),
        })
      },
    })
  }

  const isPending = create.isPending || update.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90vh] overflow-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit store") : t("Add store")}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <Field
              label={t("Name")}
              autoFocus={!editing}
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
            />
            <Field
              label={t("Code")}
              placeholder="MB"
              maxLength={4}
              value={form.code}
              onChange={(e) => setField("code", e.target.value)}
            />
          </div>
          <Field
            label={t("Address")}
            value={form.address}
            onChange={(e) => setField("address", e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={t("Default currency")}
              value={form.defaultCurrency}
              onChange={(v) => setField("defaultCurrency", v as CurrencyCode)}
              options={CURRENCY_OPTIONS}
            />
            {editing ? (
              <Field
                label={t("Manager")}
                value={getManagerName(editing)}
                disabled
              />
            ) : null}
          </div>

          <div className="flex flex-col gap-4 border-t border-border pt-4">
            <SwitchField
              label={t("Send sales to the PEDS POS")}
              checked={form.pedsEnabled}
              onChange={(isOn) => setField("pedsEnabled", isOn)}
            />
            {form.pedsEnabled ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label={t("PEDS address")}
                  className="sm:col-span-2"
                  placeholder={t("http://192.168.1.50:2010")}
                  value={form.pedsBaseUrl}
                  onChange={(e) => setField("pedsBaseUrl", e.target.value)}
                />
                <Field
                  label={t("POS ID")}
                  placeholder={t("POS-001")}
                  value={form.pedsPosId}
                  onChange={(e) => setField("pedsPosId", e.target.value)}
                />
                <Field
                  label={t("Machine ID")}
                  placeholder={t("AAD0001230")}
                  value={form.pedsMachineId}
                  onChange={(e) => setField("pedsMachineId", e.target.value)}
                />
                <Field
                  label={t("Username")}
                  placeholder={t("PEDSAPI")}
                  autoComplete="off"
                  value={form.pedsUsername}
                  onChange={(e) => setField("pedsUsername", e.target.value)}
                />
                <Field
                  label={t("Password")}
                  type="password"
                  autoComplete="new-password"
                  value={form.pedsPassword}
                  onChange={(e) => setField("pedsPassword", e.target.value)}
                />

                {editing ? (
                  <div className="flex flex-col items-start gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      pending={testPeds.isPending}
                      disabled={testPeds.isPending || !form.pedsBaseUrl.trim()}
                      onClick={handleTestConnection}
                    >
                      {t("Test the connection")}
                    </Button>
                    {testResult ? (
                      <p
                        role="status"
                        className={cn(
                          "flex items-start gap-2 text-sm",
                          testResult.type === "success"
                            ? "text-positive"
                            : "text-destructive"
                        )}
                      >
                        {testResult.type === "success" ? (
                          <CheckCircle2
                            aria-hidden
                            strokeWidth={1.5}
                            className="mt-0.5 size-4 shrink-0"
                          />
                        ) : (
                          <XCircle
                            aria-hidden
                            strokeWidth={1.5}
                            className="mt-0.5 size-4 shrink-0"
                          />
                        )}
                        {testResult.message}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <ErrorText>{error}</ErrorText>
          <FormButtons
            submitLabel={editing ? t("Save") : t("Add store")}
            pending={isPending}
            onCancel={() => onOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
