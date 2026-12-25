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
import type { ReportType, ReportParams } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { BarChart3 } from "lucide-react"

const REPORT_TYPES: { value: ReportType; label: string }[] = [
  { value: "sales", label: "Sales" },
  { value: "goodIns", label: "Stock In" },
  { value: "stockouts", label: "Stock Out" },
  { value: "remaining", label: "Remaining Products" },
]

const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  eur: "EUR (€)",
  usd: "USD ($)",
  birr: "Birr (Br)",
  visa: "Visa ($)",
  gbp: "GBP (£)",
}

function formatDateInput(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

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
    if (isAdmin) return "Store (optional)"
    return "Store"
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
      <CardContent className="grid w-full grid-cols-1 items-start gap-4 px-5 py-1 xl:items-end sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(160px,1fr))]">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="report-type">Report type</Label>
          <Select value={type} onValueChange={(v) => setType(v as ReportType)}>
            <SelectTrigger id="report-type" className="w-full">
              <SelectValue placeholder="Select type" />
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
            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="report-start-date">Start date</Label>
              <Input
                id="report-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="report-end-date">End date</Label>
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
              <SelectValue placeholder="All stores" />
            </SelectTrigger>
            <SelectContent>
              {isAdmin && <SelectItem value="all">All stores</SelectItem>}
              {storesData?.map((s) => (
                <SelectItem key={s._id} value={s._id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="report-currency">Currency</Label>
          <Select
            value={currency}
            onValueChange={(v) => setCurrency(v as CurrencyCode)}
          >
            <SelectTrigger id="report-currency" className="w-full">
              <SelectValue placeholder="Select currency" />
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

        <div className="flex sm:col-span-2 xl:col-span-1">
          <Button onClick={handleGenerate} disabled={isLoading} className="w-full">
            <BarChart3 data-icon="inline-start" strokeWidth={1.5} />
            {isLoading ? "Generating…" : "Generate report"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
