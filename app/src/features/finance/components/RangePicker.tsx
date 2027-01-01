import type { ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { thisMonth, thisYear } from "../range"
import type { DateRange } from "../types"
import { t } from "@/lib/i18n"

const PRESETS = [
  { label: t("This month"), get: thisMonth },
  { label: t("This year"), get: thisYear },
]

/** The row of filters above a page. Others go in it as children. */
export function RangePicker({
  range,
  onChange,
  children,
}: {
  range: DateRange
  onChange: (range: DateRange) => void
  children?: ReactNode
}) {
  return (
    <div className="page-row items-center gap-y-2">
      <div className="flex h-10 gap-0.5 rounded-lg bg-muted p-1 max-sm:h-12 @2xl:col-span-4 @5xl:col-span-3">
        {PRESETS.map(({ label, get }) => {
          const preset = get()
          const active = preset.from === range.from && preset.to === range.to
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(preset)}
              className={cn(
                "flex-1 rounded-md px-2 text-sm whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring active:opacity-80",
                active
                  ? "bg-card text-foreground ring-1 ring-border"
                  : "text-subtle-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          )
        })}
      </div>
      <Input
        type="date"
        aria-label={t("From")}
        className="col-span-6 text-sm @2xl:col-span-4 @5xl:col-span-2"
        value={range.from}
        onChange={(e) => onChange({ ...range, from: e.target.value })}
      />
      <Input
        type="date"
        aria-label={t("To")}
        className="col-span-6 text-sm @2xl:col-span-4 @5xl:col-span-2"
        value={range.to}
        onChange={(e) => onChange({ ...range, to: e.target.value })}
      />
      {children}
    </div>
  )
}
