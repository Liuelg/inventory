import { useState } from "react"
import { FormActions } from "@/components/ui/form-actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useStores } from "@/features/stores/hooks"
import {
  useSaveTaxSettings,
  useSetAllProductsTaxable,
  useTaxSettings,
} from "../hooks"
import type { TaxSettings, TaxSettingsPayload } from "../types"
import { t } from "@/lib/i18n"

const TEXT_FIELDS = [
  { key: "legalName", label: t("Registered business name") },
  { key: "tin", label: t("TIN (10 digits)") },
  { key: "vatNumber", label: t("VAT registration number") },
  { key: "address", label: t("Address") },
  { key: "phone", label: t("Phone") },
] as const

function Fields({
  settings,
  onDone,
}: {
  settings: TaxSettings
  onDone: () => void
}) {
  const [form, setForm] = useState<TaxSettingsPayload>(() => ({
    legalName: settings.legalName,
    tin: settings.tin,
    vatNumber: settings.vatNumber,
    address: settings.address,
    phone: settings.phone,
    vatRate: settings.vatRate,
    pricesIncludeVat: settings.pricesIncludeVat,
    stores: settings.stores,
  }))
  const { data: stores } = useStores()
  const save = useSaveTaxSettings()
  const setTaxable = useSetAllProductsTaxable()
  const error = save.error ?? setTaxable.error

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate(form, { onSuccess: onDone })
      }}
    >
      {TEXT_FIELDS.map(({ key, label }) => (
        <div key={key} className="grid gap-2">
          <Label htmlFor={`tax-${key}`}>{label}</Label>
          <Input
            id={`tax-${key}`}
            value={form[key]}
            inputMode={key === "tin" ? "numeric" : undefined}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        </div>
      ))}
      <div className="grid gap-2">
        <Label htmlFor="tax-rate">{t("VAT rate (%)")}</Label>
        <Input
          id="tax-rate"
          type="number"
          min="0"
          max="100"
          step="0.01"
          value={form.vatRate}
          onChange={(e) =>
            setForm({ ...form, vatRate: Number(e.target.value) })
          }
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4"
          checked={form.pricesIncludeVat}
          onChange={(e) =>
            setForm({ ...form, pricesIncludeVat: e.target.checked })
          }
        />
        {t("Sale prices already include VAT")}
      </label>

      <fieldset className="grid gap-2 border-t pt-4">
        <legend className="sr-only">{t("Stores")}</legend>
        <p className="text-sm font-medium">
          {t("Register sales from these stores")}
        </p>
        {stores?.map((store) => (
          <label key={store._id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4"
              disabled={store.pedsEnabled}
              checked={form.stores.includes(store._id)}
              onChange={(e) =>
                setForm({
                  ...form,
                  stores: e.target.checked
                    ? [...form.stores, store._id]
                    : form.stores.filter((id) => id !== store._id),
                })
              }
            />
            {store.name}
            {store.pedsEnabled ? (
              <span className="text-muted-foreground">{t("uses PEDS")}</span>
            ) : null}
          </label>
        ))}
      </fieldset>

      <div className="grid gap-2 border-t pt-4 text-sm">
        <p className="font-medium">{t("Product tax")}</p>
        <p className="text-muted-foreground">
          {t(
            "{0} products charge VAT, {1} do not. Change single products in Products.",
            settings.products.taxable,
            settings.products.nonTaxable
          )}
        </p>
        {settings.products.nonTaxable > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit"
            disabled={setTaxable.isPending}
            onClick={() => setTaxable.mutate(true)}
          >
            {t("Charge VAT on all products")}
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error.message}
        </p>
      ) : null}
      <FormActions>
        <Button type="button" variant="outline" onClick={onDone}>
          {t("Cancel")}
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {t("Save")}
        </Button>
      </FormActions>
    </form>
  )
}

export function TaxSettingsForm({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { data: settings, error } = useTaxSettings(open)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-auto">
        <DialogHeader>
          <DialogTitle>{t("Tax settings")}</DialogTitle>
          <DialogDescription>
            {t("These details are printed on every tax invoice.")}
          </DialogDescription>
        </DialogHeader>
        {settings ? (
          <Fields settings={settings} onDone={onClose} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {error?.message ?? t("Loading…")}
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
