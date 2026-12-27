import { dateLocale, language, t } from "@/lib/i18n"

/** 26890 → "26,890", 12.5 → "12.50" */
export function formatAmount(value: number) {
  const digits = Number.isInteger(value) ? 0 : 2
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: 2,
  })
}

export function plural(count: number, one: string, many = `${one}s`) {
  const noun = language === "am" ? t(one) : count === 1 ? one : many
  return `${count.toLocaleString("en-US")} ${noun}`
}

/** "Today", "Yesterday", "Fri, Dec 25" or, in another year, "Dec 25, 2025" */
export function formatDay(value?: string | Date | null) {
  if (!value) return t("No date")
  const date = new Date(value)
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === now.toDateString()) return t("Today")
  if (date.toDateString() === yesterday.toDateString()) return t("Yesterday")
  return date.toLocaleDateString(
    dateLocale,
    date.getFullYear() === now.getFullYear()
      ? { weekday: "short", month: "short", day: "numeric" }
      : { month: "short", day: "numeric", year: "numeric" }
  )
}

export function formatTime(value: string | Date) {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })
}
