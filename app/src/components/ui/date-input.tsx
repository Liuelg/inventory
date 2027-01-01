import type { ChangeEvent, ComponentProps } from "react"

import {
  ETHIOPIAN_MONTHS,
  ethiopianMonthLength,
  fromEthiopian,
  toDateValue,
  toEthiopian,
  type EthiopianDate,
} from "@/lib/date"
import { t } from "@/lib/i18n"

/** Used like any date input: its value is "2026-12-27", or "" for no date */
type Props = Pick<
  ComponentProps<"input">,
  "id" | "value" | "onChange" | "required" | "disabled" | "aria-label"
>

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

const selectClass =
  "h-full min-w-0 cursor-pointer appearance-none bg-transparent text-center text-sm outline-none focus-visible:text-brand [&>option]:bg-popover [&>option]:text-popover-foreground"

/** The browser's date picker is always Gregorian, so Amharic gets its own */
export function EthiopianDateInput({
  id,
  value: given,
  onChange: report,
  required,
  disabled,
  "aria-label": label,
}: Props) {
  const value = String(given ?? "")
  const onChange = (next: string) =>
    report?.({ target: { value: next } } as ChangeEvent<HTMLInputElement>)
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
      aria-label={label}
      className="flex h-10 w-full min-w-0 items-center rounded-lg border border-input bed px-1 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 max-sm:h-11"
    >
      <select
        required={required}
        disabled={disabled}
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
        required={required}
        disabled={disabled}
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
        required={required}
        disabled={disabled}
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
