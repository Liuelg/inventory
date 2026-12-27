import { dateLocale, language, t } from "@/lib/i18n"

export const ETHIOPIAN_MONTHS = [
  "መስከረም",
  "ጥቅምት",
  "ኅዳር",
  "ታኅሣሥ",
  "ጥር",
  "የካቲት",
  "መጋቢት",
  "ሚያዝያ",
  "ግንቦት",
  "ሰኔ",
  "ሐምሌ",
  "ነሐሴ",
  "ጳጉሜን",
]

const DAY_MS = 86400000
/** Days from 1 January 1970 back to 1 Meskerem of year 1 */
const EPOCH_OFFSET = 716367

export type EthiopianDate = { year: number; month: number; day: number }

/** Twelve months of 30 days, then Pagume with 5 days, or 6 every fourth year */
export function ethiopianMonthLength(year: number, month: number) {
  if (month < 13) return 30
  return year % 4 === 3 ? 6 : 5
}

/** Uses the day on the device's clock, so no time zone can move it */
export function toEthiopian(date: Date): EthiopianDate {
  const days =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS +
    EPOCH_OFFSET
  const year = Math.floor((4 * days + 1463) / 1461)
  const dayOfYear = days - (365 * (year - 1) + Math.floor(year / 4))
  return {
    year,
    month: Math.floor(dayOfYear / 30) + 1,
    day: (dayOfYear % 30) + 1,
  }
}

export function fromEthiopian({ year, month, day }: EthiopianDate) {
  const days =
    365 * (year - 1) +
    Math.floor(year / 4) +
    30 * (month - 1) +
    (day - 1) -
    EPOCH_OFFSET
  const utc = new Date(days * DAY_MS)
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate())
}

/** The value of a date input, "2026-12-27" */
export function toDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/** The first day of this month, in the calendar of the chosen language */
export function startOfMonth(date: Date) {
  if (language === "am") return fromEthiopian({ ...toEthiopian(date), day: 1 })
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

/** In Amharic "ታኅሣሥ 18፣ 2019", otherwise as the options say ("12/27/2026") */
export function formatDate(
  value: string | Date,
  options?: Intl.DateTimeFormatOptions
) {
  const date = new Date(value)
  if (language !== "am" || Number.isNaN(date.getTime()))
    return date.toLocaleDateString("en-US", options)
  const { year, month, day } = toEthiopian(date)
  const weekday = options?.weekday
    ? `${date.toLocaleDateString(dateLocale, { weekday: options.weekday })}፣ `
    : ""
  const withYear = !options || options.year ? `፣ ${year}` : ""
  return `${weekday}${ETHIOPIAN_MONTHS[month - 1]} ${day}${withYear}`
}

export function formatTime(value: string | Date) {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })
}

export function formatDateTime(value: string | Date) {
  return language === "am"
    ? `${formatDate(value)} ${formatTime(value)}`
    : new Date(value).toLocaleString()
}

const yearOf = (date: Date) =>
  language === "am" ? toEthiopian(date).year : date.getFullYear()

/** "Today", "Yesterday", "Fri, Dec 25" or, in another year, "Dec 25, 2025" */
export function formatDay(value?: string | Date | null) {
  if (!value) return t("No date")
  const date = new Date(value)
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === now.toDateString()) return t("Today")
  if (date.toDateString() === yesterday.toDateString()) return t("Yesterday")
  return formatDate(
    date,
    yearOf(date) === yearOf(now)
      ? { weekday: "short", month: "short", day: "numeric" }
      : { month: "short", day: "numeric", year: "numeric" }
  )
}
