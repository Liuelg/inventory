import { useState } from "react"
import { Field, SelectField } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { useStores } from "@/features/stores/hooks"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import type { ReportType, ReportParams } from "../types"
import type { CurrencyCode } from "@/features/currency/types"

const REPORT_TYPES: { value: ReportType; label: string }[] = [
  { value: "sales", label: "Sales" },
  { value: "goodIns", label: "Stock in" },
  { value: "stockouts", label: "Stockouts" },
  { value: "remaining", label: "Remaining products" },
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
  // Finance sees every store, like an admin
  const isAdmin = session?.role === "admin" || session?.role === "finance"
  const userStore = session?.store

  const [type, setType] = useState<ReportType>("sales")
  const [startDate, setStartDate] = useState(formatDateInput(new Date()))
  const [endDate, setEndDate] = useState(formatDateInput(new Date()))
  const [store, setStore] = useState<string>(userStore || "all")
  const [currency, setCurrency] = useState<CurrencyCode>("usd")

  const { data: storesData } = useStores()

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
    <div className="page-row items-end gap-y-3">
      <SelectField
        label="Report"
        className="@2xl:col-span-4 @7xl:col-span-2"
        value={type}
        onChange={(v) => setType(v as ReportType)}
        options={REPORT_TYPES}
      />

      {type !== "remaining" ? (
        <>
          <Field
            label="From"
            type="date"
            className="col-span-6 text-sm @2xl:col-span-4 @7xl:col-span-2"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Field
            label="To"
            type="date"
            className="col-span-6 text-sm @2xl:col-span-4 @7xl:col-span-2"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </>
      ) : null}

      <SelectField
        label="Store"
        className="col-span-6 @2xl:col-span-4 @7xl:col-span-2"
        placeholder="All stores"
        value={isAdmin ? store : userStore || "all"}
        onChange={handleStoreChange}
        disabled={!isAdmin}
        options={[
          ...(isAdmin ? [{ value: "all", label: "All stores" }] : []),
          ...(storesData ?? []).map((s) => ({ value: s._id, label: s.name })),
        ]}
      />
      <SelectField
        label="Currency"
        className="col-span-6 @2xl:col-span-4 @7xl:col-span-2"
        value={currency}
        onChange={(v) => setCurrency(v as CurrencyCode)}
        options={(Object.keys(CURRENCY_LABELS) as CurrencyCode[]).map(
          (code) => ({ value: code, label: CURRENCY_LABELS[code] })
        )}
      />

      <Button
        onClick={handleGenerate}
        pending={isLoading}
        className="h-10 @2xl:col-span-4 @7xl:col-span-2"
      >
        {isLoading ? "Generating…" : "Generate report"}
      </Button>
    </div>
  )
}
