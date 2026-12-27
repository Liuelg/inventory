import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useStores } from "@/features/stores/hooks"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { cn } from "@/lib/utils"
import type { ReportType, ReportParams } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { BarChart3 } from "lucide-react"
import { t } from "@/lib/i18n"

const REPORT_TYPES: { value: ReportType; label: string }[] = [
  { value: "sales", label: t("Sales") },
  { value: "goodIns", label: t("Stock in") },
  { value: "stockouts", label: t("Stockouts") },
  { value: "remaining", label: t("Remaining products") },
]

const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  eur: "EUR (€)",
  usd: "USD ($)",
  birr: t("Birr (Br)"),
  visa: t("Visa ($)"),
  gbp: "GBP (£)",
}

function formatDateInput(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function daysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date
}

const PRESETS: { label: string; range: () => [Date, Date] }[] = [
  { label: t("Today"), range: () => [new Date(), new Date()] },
  { label: t("7 days"), range: () => [daysAgo(6), new Date()] },
  { label: t("30 days"), range: () => [daysAgo(29), new Date()] },
  {
    label: t("This month"),
    range: () => {
      const now = new Date()
      return [new Date(now.getFullYear(), now.getMonth(), 1), now]
    },
  },
]

type Props = {
  onGenerate: (params: ReportParams) => void
  isLoading: boolean
}

export function ReportFilters({ onGenerate, isLoading }: Props) {
  const { data: session } = useAuthSession()
  const isAdmin = session?.role === "admin"
  const userStore = session?.store

  const [type, setType] = useState<ReportType>("sales")
  const [startDate, setStartDate] = useState(formatDateInput(new Date()))
  const [endDate, setEndDate] = useState(formatDateInput(new Date()))
  const [store, setStore] = useState<string>(userStore || "all")
  const [currency, setCurrency] = useState<CurrencyCode>("usd")

  const { data: storesData } = useStores()

  const storeLabel = useMemo(() => {
    if (isAdmin) return t("Store")
    return t("Store")
  }, [isAdmin])

  const handleStoreChange = (storeId: string) => {
    setStore(storeId)
    const selected = storesData?.find((s) => s._id === storeId)
    if (selected?.defaultCurrency) {
      setCurrency(selected.defaultCurrency as CurrencyCode)
    }
  }

  const handleGenerate = () => {
    const params: ReportParams = {
      type,
      startDate,
      endDate,
      timezoneOffset: new Date().getTimezoneOffset(),
      currency,
    }
    const effectiveStore = isAdmin ? store : userStore
    if (effectiveStore && effectiveStore !== "all") {
      params.store = effectiveStore
    }
    onGenerate(params)
  }

  return (
    <Card>
      <CardContent className="grid w-full grid-cols-2 items-start gap-4 px-4 py-1 md:px-5 xl:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] xl:items-end">
        <div className="flex min-w-0 flex-col gap-2 max-sm:col-span-2">
          <Label htmlFor="report-type">{t("Report type")}</Label>
          <Select value={type} onValueChange={(v) => setType(v as ReportType)}>
            <SelectTrigger id="report-type" className="w-full">
              <SelectValue placeholder={t("Select type")} />
            </SelectTrigger>
            <SelectContent>
              {REPORT_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {type !== "remaining" && (
          <>
            <div
              role="group"
              aria-label={t("Quick dates")}
              className="col-span-2 flex gap-2 xl:col-span-full"
            >
              {PRESETS.map(({ label, range }) => {
                const [start, end] = range().map(formatDateInput)
                const selected = start === startDate && end === endDate
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setStartDate(start)
                      setEndDate(end)
                    }}
                    className={cn(
                      "h-9 min-w-0 flex-auto rounded-lg border px-1.5 text-[13px] whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none sm:px-3",
                      selected
                        ? "border-brand text-foreground"
                        : "border-input text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="report-start-date">{t("From")}</Label>
              <Input
                id="report-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="report-end-date">{t("To")}</Label>
              <Input
                id="report-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </>
        )}

        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="report-store">{storeLabel}</Label>
          <Select
            value={isAdmin ? store : userStore || "all"}
            onValueChange={handleStoreChange}
            disabled={!isAdmin}
          >
            <SelectTrigger id="report-store" className="w-full">
              <SelectValue placeholder={t("All stores")} />
            </SelectTrigger>
            <SelectContent>
              {isAdmin && (
                <SelectItem value="all">{t("All stores")}</SelectItem>
              )}
              {storesData?.map((s) => (
                <SelectItem key={s._id} value={s._id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="report-currency">{t("Currency")}</Label>
          <Select
            value={currency}
            onValueChange={(v) => setCurrency(v as CurrencyCode)}
          >
            <SelectTrigger id="report-currency" className="w-full">
              <SelectValue placeholder={t("Select currency")} />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(CURRENCY_LABELS) as CurrencyCode[]).map((code) => (
                <SelectItem key={code} value={code}>
                  {CURRENCY_LABELS[code]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="col-span-2 flex xl:col-span-1">
          <Button
            onClick={handleGenerate}
            disabled={isLoading}
            className="w-full"
          >
            <BarChart3 data-icon="inline-start" strokeWidth={1.5} />
            {isLoading ? t("Generating…") : t("Generate report")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
