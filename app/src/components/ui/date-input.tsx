import { Input } from "@/components/ui/input"
import {
  ETHIOPIAN_MONTHS,
  ethiopianMonthLength,
  fromEthiopian,
  toDateValue,
  toEthiopian,
  type EthiopianDate,
} from "@/lib/date"
import { language, t } from "@/lib/i18n"

type Props = {
  id?: string
  /** "2026-12-27", or "" for no date */
  value: string
  onChange: (value: string) => void
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

const selectClass =
  "h-full min-w-0 cursor-pointer appearance-none bg-transparent text-center text-sm outline-none focus-visible:text-brand [&>option]:bg-popover [&>option]:text-popover-foreground"

/** The browser's date picker is always Gregorian, so Amharic gets its own */
function EthiopianDateInput({ id, value, onChange }: Props) {
  const today = toEthiopian(new Date())
  const date = value ? toEthiopian(new Date(`${value}T00:00:00`)) : null
  const { year, month } = date ?? today
  const years = range(
    Math.min(today.year - 5, year),
    Math.max(today.year + 1, year)
  )

  // The first part picked fills in the others from today; an empty part clears
  const pick = (part: keyof EthiopianDate, picked: string) => {
    if (!picked) return onChange("")
    const next = { ...(date ?? today), [part]: Number(picked) }
    next.day = Math.min(next.day, ethiopianMonthLength(next.year, next.month))
    onChange(toDateValue(fromEthiopian(next)))
  }

  return (
    <div
      role="group"
      className="flex h-10 w-full min-w-0 items-center rounded-lg border border-input bg-transparent px-1 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 max-sm:h-11 dark:bg-input/30"
    >
      <select
        id={id}
        aria-label={t("Month")}
        className={`${selectClass} flex-[2]`}
        value={date?.month ?? ""}
        onChange={(e) => pick("month", e.target.value)}
      >
        <option value="">{t("Month")}</option>
        {ETHIOPIAN_MONTHS.map((name, index) => (
          <option key={name} value={index + 1}>
            {name}
          </option>
        ))}
      </select>
      <select
        aria-label={t("Day")}
        className={`${selectClass} flex-1`}
        value={date?.day ?? ""}
        onChange={(e) => pick("day", e.target.value)}
      >
        <option value="">{t("Day")}</option>
        {range(1, ethiopianMonthLength(year, month)).map((day) => (
          <option key={day} value={day}>
            {day}
          </option>
        ))}
      </select>
      <select
        aria-label={t("Year")}
        className={`${selectClass} flex-[1.4]`}
        value={date?.year ?? ""}
        onChange={(e) => pick("year", e.target.value)}
      >
        <option value="">{t("Year")}</option>
        {years.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  )
}

export function DateInput(props: Props) {
  if (language === "am") return <EthiopianDateInput {...props} />
  return (
    <Input
      id={props.id}
      type="date"
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
    />
  )
}
