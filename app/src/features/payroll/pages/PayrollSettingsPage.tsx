import { useState, type FormEvent } from "react"
import { Plus, X } from "lucide-react"
import { ErrorText, Field, PageHeader, PANEL } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { payrollApi } from "../api"
import { usePayrollSettings, useRefreshPayroll } from "../hooks"
import type { PayrollSettings } from "../types"
import { t } from "@/lib/i18n"

// Columns of the tax brackets, and of the fields beside them
const UP_TO = "col-span-6 @5xl:col-span-4"
const RATE = "col-span-4 @5xl:col-span-2"
const THIRD = "@2xl:col-span-4 @5xl:col-span-full"

function SettingsForm({ settings }: { settings: PayrollSettings }) {
  const refresh = useRefreshPayroll()
  const [brackets, setBrackets] = useState(() =>
    settings.brackets.map((b) => ({
      upTo: b.upTo === null ? "" : String(b.upTo),
      rate: String(b.rate),
    }))
  )
  const [employee, setEmployee] = useState(String(settings.employeePension))
  const [employer, setEmployer] = useState(String(settings.employerPension))
  const [workingDays, setWorkingDays] = useState(String(settings.workingDays))
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const last = brackets.length - 1

  const change = (index: number, key: "upTo" | "rate", value: string) =>
    setBrackets((prev) =>
      prev.map((b, i) => (i === index ? { ...b, [key]: value } : b))
    )

  async function save(e: FormEvent) {
    e.preventDefault()
    setMessage(null)
    setError(null)
    setIsPending(true)
    try {
      await payrollApi.saveSettings({
        brackets: brackets.map((b, i) => ({
          upTo: i === last ? null : Number(b.upTo),
          rate: Number(b.rate),
        })),
        employeePension: Number(employee),
        employerPension: Number(employer),
        workingDays: Number(workingDays),
      })
      await refresh()
      setMessage(
        t("Saved. Recalculate any draft payroll to use the new rates.")
      )
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsPending(false)
    }
  }

  const percent = { type: "number", min: "0", max: "100", step: "0.01" }

  return (
    <form onSubmit={save} className="page-row items-start gap-y-4">
      <section className={cn(PANEL, "page-row p-5 @5xl:col-span-7")}>
        <h2 className="text-base font-medium">{t("Monthly income tax")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("Each part of the pay is taxed at the rate of its own bracket")}
        </p>
        <div className="page-row mt-4 gap-y-2 text-sm">
          <div className="page-row text-muted-foreground">
            <span className={UP_TO}>{t("Up to (birr)")}</span>
            <span className={RATE}>{t("Rate (%)")}</span>
          </div>
          {brackets.map((bracket, index) => (
            <div key={index} className="page-row items-center">
              {index === last ? (
                <span className={UP_TO}>{t("Everything above")}</span>
              ) : (
                <Input
                  className={UP_TO}
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  aria-label={t("Bracket {0} up to", index + 1)}
                  value={bracket.upTo}
                  onChange={(e) => change(index, "upTo", e.target.value)}
                />
              )}
              <Input
                className={RATE}
                {...percent}
                required
                aria-label={t("Bracket {0} rate", index + 1)}
                value={bracket.rate}
                onChange={(e) => change(index, "rate", e.target.value)}
              />
              {index === last ? null : (
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="col-span-2 justify-self-end @5xl:col-span-1"
                  aria-label={t("Remove bracket {0}", index + 1)}
                  onClick={() =>
                    setBrackets((prev) => prev.filter((_, i) => i !== index))
                  }
                >
                  <X />
                </Button>
              )}
            </div>
          ))}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-3 justify-self-start"
          onClick={() =>
            setBrackets((prev) => [
              ...prev.slice(0, -1),
              { upTo: "", rate: "" },
              prev[prev.length - 1],
            ])
          }
        >
          <Plus data-icon="inline-start" />
          {t("Add bracket")}
        </Button>
      </section>
      <section className={cn(PANEL, "page-row gap-y-4 p-5 @5xl:col-span-5")}>
        <h2 className="text-base font-medium">
          {t("Pension and unpaid days")}
        </h2>
        <Field
          label={t("Employee pension (%)")}
          className={THIRD}
          {...percent}
          required
          value={employee}
          onChange={(e) => setEmployee(e.target.value)}
        />
        <Field
          label={t("Company pension (%)")}
          className={THIRD}
          {...percent}
          required
          value={employer}
          onChange={(e) => setEmployer(e.target.value)}
        />
        <Field
          label={t("Working days a month")}
          className={THIRD}
          type="number"
          min="1"
          max="31"
          required
          hint={t("An unpaid day costs the salary divided by this")}
          value={workingDays}
          onChange={(e) => setWorkingDays(e.target.value)}
        />
      </section>
      <ErrorText>{error}</ErrorText>
      {message ? (
        <p className="text-sm text-positive" role="status">
          {message}
        </p>
      ) : null}
      <Button type="submit" className="justify-self-start" pending={isPending}>
        {isPending ? t("Saving…") : t("Save")}
      </Button>
    </form>
  )
}

export function PayrollSettingsPage() {
  const { data: settings, error } = usePayrollSettings()
  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Tax and pension")}
        description={t(
          "Starts with the Ethiopian rates in force since July 2025. Check them with your accountant."
        )}
      />
      <ErrorText>{error?.message}</ErrorText>
      {settings ? (
        <SettingsForm settings={settings} />
      ) : error ? null : (
        <Skeleton className="h-64 @5xl:col-span-7" />
      )}
    </div>
  )
}
