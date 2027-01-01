import { useState } from "react"
import { ErrorText, FilterSelect } from "@/components/erp"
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
import { Settings } from "lucide-react"
import {
  useCurrencyRates,
  useUpdateCurrencyRates,
  useSyncCurrencyRates,
} from "@/features/currency/hooks"
import { useAuthSession } from "@/hooks/use-auth-session"
import type { CurrencyCode, CurrencyRates } from "@/features/currency/types"
import { t } from "@/lib/i18n"

const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  eur: "EUR (€)",
  usd: "USD ($)",
  birr: t("Birr (Br)"),
  visa: t("Visa ($)"),
  gbp: "GBP (£)",
}

const CODES = Object.keys(CURRENCY_LABELS) as CurrencyCode[]

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  eur: "€",
  usd: "$",
  birr: "Br",
  visa: "Visa $",
  gbp: "£",
}

type Props = {
  value: CurrencyCode
  onChange: (value: CurrencyCode) => void
}

export function getCurrencySymbol(code: CurrencyCode): string {
  return CURRENCY_SYMBOLS[code]
}

export function CurrencySelector({ value, onChange }: Props) {
  const { data: session } = useAuthSession()
  const isAdmin = session?.role === "admin"
  const { data: ratesData } = useCurrencyRates()
  const updateRates = useUpdateCurrencyRates()
  const syncRates = useSyncCurrencyRates()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [formRates, setFormRates] = useState<CurrencyRates>({
    eur: 1,
    usd: 1,
    birr: 1,
    visa: 1,
    gbp: 1,
  })

  const latestRates = ratesData?.data?.rates

  function openSettings() {
    if (latestRates) {
      setFormRates({ ...latestRates })
    }
    updateRates.reset()
    syncRates.reset()
    setSettingsOpen(true)
  }

  function handleSave() {
    updateRates.mutate(
      { base: "USD", rates: formRates },
      {
        onSuccess: () => setSettingsOpen(false),
      }
    )
  }

  return (
    <>
      <div className="flex items-center justify-end gap-1">
        <FilterSelect
          label={t("Show totals in")}
          className="w-32 min-w-0 shrink"
          value={value}
          onChange={(v) => onChange(v as CurrencyCode)}
          options={CODES.map((code) => ({
            value: code,
            label: CURRENCY_LABELS[code],
          }))}
        />

        {isAdmin && (
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            onClick={openSettings}
            aria-label={t("Edit exchange rates")}
          >
            <Settings strokeWidth={1.5} />
          </Button>
        )}
      </div>

      {isAdmin && (
        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("Exchange rates")}</DialogTitle>
              <DialogDescription>
                {t(
                  "What 1 USD is worth in each currency. Sale totals are converted with these rates."
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="divide-y divide-border border-y border-border">
              {(Object.keys(formRates) as CurrencyCode[]).map((code) => (
                <div
                  key={code}
                  className="flex items-center justify-between gap-4 py-2"
                >
                  <Label htmlFor={`rate-${code}`} className="font-normal">
                    {CURRENCY_LABELS[code]}
                  </Label>
                  <Input
                    id={`rate-${code}`}
                    type="number"
                    min="0.0001"
                    step="any"
                    className="w-36 text-right font-sans text-sm tabular-nums"
                    value={formRates[code]}
                    onChange={(e) =>
                      setFormRates((prev) => ({
                        ...prev,
                        [code]: Number(e.target.value) || 0,
                      }))
                    }
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className="min-w-0 flex-1 text-xs text-muted-foreground">
                {t(
                  "Frankfurter gives the latest EUR rate. Birr has to be typed in."
                )}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  syncRates.mutate(undefined, {
                    onSuccess: (res) => {
                      if (res.data?.rates) {
                        setFormRates({ ...res.data.rates })
                      }
                    },
                  })
                }}
                pending={syncRates.isPending}
              >
                {syncRates.isPending
                  ? t("Getting rates…")
                  : t("Get latest rates")}
              </Button>
            </div>
            <ErrorText>
              {(updateRates.error ?? syncRates.error)?.message}
            </ErrorText>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSettingsOpen(false)}>
                {t("Cancel")}
              </Button>
              <Button onClick={handleSave} pending={updateRates.isPending}>
                {updateRates.isPending ? t("Saving…") : t("Save rates")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
