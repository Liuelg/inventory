import { useState } from "react"
import { FormActions } from "@/components/ui/form-actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useCreateStore, useUpdateStore, useTestPedsConnection } from "../hooks"
import type { Store, StorePayload } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { Loader2, CheckCircle2, XCircle } from "lucide-react"
import { t } from "@/lib/i18n"

interface StoreFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: Store | null
  onSuccess?: () => void
}

const CURRENCY_OPTIONS: { value: CurrencyCode; label: string }[] = [
  { value: "usd", label: "USD ($)" },
  { value: "birr", label: t("Birr (Br)") },
  { value: "eur", label: "EUR (€)" },
  { value: "visa", label: t("Visa ($)") },
  { value: "gbp", label: "GBP (£)" },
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
            ? t("Connected — {0}", data.message)
            : t("PEDS responded but connection failed — {0}", data.message),
        })
      },
      onError: (err) => {
        setTestResult({
          type: "error",
          message:
            err.message ||
            t("Failed to reach PEDS. Check the Base URL and credentials."),
        })
      },
    })
  }

  const isPending = create.isPending || update.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit store") : t("Add store")}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? t("Update the store details.")
              : t("Fill in the details for the new store.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="store-name">{t("Name")}</Label>
            <Input
              id="store-name"
              placeholder={t("Store name")}
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="store-code">{t("Branch code")}</Label>
            <Input
              id="store-code"
              placeholder={t("e.g. MB")}
              maxLength={4}
              value={form.code}
              onChange={(e) => setField("code", e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="store-address">{t("Address")}</Label>
            <Input
              id="store-address"
              placeholder={t("Store address")}
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="store-currency">{t("Default currency")}</Label>
            <Select
              value={form.defaultCurrency}
              onValueChange={(v) =>
                setField("defaultCurrency", v as CurrencyCode)
              }
            >
              <SelectTrigger id="store-currency">
                <SelectValue placeholder={t("Select currency")} />
              </SelectTrigger>
              <SelectContent>
                {CURRENCY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {editing ? (
            <div className="grid gap-2">
              <Label htmlFor="store-manager-name">{t("Manager")}</Label>
              <Input
                id="store-manager-name"
                value={getManagerName(editing)}
                disabled
                className="bg-muted"
              />
            </div>
          ) : null}

          <div className="mt-2 border-t pt-4">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.pedsEnabled}
                onChange={(e) => setField("pedsEnabled", e.target.checked)}
                className="h-4 w-4"
              />
              {t("Connect to a PEDS till")}
            </label>
          </div>

          {form.pedsEnabled && (
            <div className="flex flex-col gap-3 rounded-md border p-3">
              <div className="grid gap-2">
                <Label htmlFor="peds-base-url">{t("PEDS Base URL")}</Label>
                <Input
                  id="peds-base-url"
                  placeholder="http://192.168.1.50:2010"
                  value={form.pedsBaseUrl}
                  onChange={(e) => setField("pedsBaseUrl", e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="peds-pos-id">POS ID</Label>
                  <Input
                    id="peds-pos-id"
                    placeholder="POS-001"
                    value={form.pedsPosId}
                    onChange={(e) => setField("pedsPosId", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="peds-machine-id">{t("Machine ID")}</Label>
                  <Input
                    id="peds-machine-id"
                    placeholder="AAD0001230"
                    value={form.pedsMachineId}
                    onChange={(e) => setField("pedsMachineId", e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="peds-username">{t("Username")}</Label>
                  <Input
                    id="peds-username"
                    placeholder="PEDSAPI"
                    value={form.pedsUsername}
                    onChange={(e) => setField("pedsUsername", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="peds-password">{t("Password")}</Label>
                  <Input
                    id="peds-password"
                    type="password"
                    placeholder="••••••"
                    value={form.pedsPassword}
                    onChange={(e) => setField("pedsPassword", e.target.value)}
                  />
                </div>
              </div>

              {editing && (
                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-fit"
                    disabled={testPeds.isPending || !form.pedsBaseUrl.trim()}
                    onClick={handleTestConnection}
                  >
                    {testPeds.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {t("Test connection")}
                  </Button>
                  {testResult && (
                    <div
                      className={`flex items-center gap-2 text-sm ${
                        testResult.type === "success"
                          ? "text-primary"
                          : "text-destructive"
                      }`}
                    >
                      {testResult.type === "success" ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                      {testResult.message}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <FormActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? t("Saving…")
                : editing
                  ? t("Save changes")
                  : t("Add store")}
            </Button>
          </FormActions>
        </form>
      </DialogContent>
    </Dialog>
  )
}
