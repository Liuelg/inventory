import * as XLSX from "xlsx"
import { formatDate, formatTime } from "@/lib/date"
import { language } from "@/lib/i18n"
import { saveFile } from "@/lib/native"

const GREGORIAN_MONTHS = [
  "ጃንዋሪ",
  "ፌብሩዋሪ",
  "ማርች",
  "ኤፕሪል",
  "ሜይ",
  "ጁን",
  "ጁላይ",
  "ኦገስት",
  "ሴፕቴምበር",
  "ኦክቶበር",
  "ኖቬምበር",
  "ዲሴምበር",
]

/** Two decimals, no currency: ERP amounts are all in birr. */
export function money(value: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const pad = (value: number) => String(value).padStart(2, "0")

/** Today where the person is, as YYYY-MM-DD. */
export function today() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** "2026-11-05" as "Nov 5, 2026", without shifting it between time zones. */
export function formatDay(day?: string) {
  if (!day) return "–"
  // Noon where the person is, so it stays the same day
  return formatDate(`${day.slice(0, 10)}T12:00:00`, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

/** A moment as "Nov 5, 2026" where the person is; `withTime` adds the time. */
export function formatMoment(moment?: string | null, withTime = false) {
  if (!moment) return "–"
  const day = formatDate(moment, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
  return withTime ? `${day}, ${formatTime(moment)}` : day
}

/**
 * "2026-11" as "November 2026". Payroll and the airport's document go by these
 * months, so in Amharic too it is the Gregorian month, by its Amharic name.
 */
export function formatPeriod(period: string, lang = language) {
  const [year, month] = period.split("-").map(Number)
  return lang === "am"
    ? `${GREGORIAN_MONTHS[month - 1]} ${year}`
    : new Date(year, month - 1, 1).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
      })
}

export function exportSheets(
  fileName: string,
  sheets: Record<string, Record<string, string | number>[]>
) {
  const book = XLSX.utils.book_new()
  for (const [name, rows] of Object.entries(sheets)) {
    const sheet = XLSX.utils.json_to_sheet(rows)
    // Otherwise every column opens equally narrow, with its text cut off
    sheet["!cols"] = Object.keys(rows[0] ?? {}).map((key) => ({
      wch: Math.min(
        50,
        2 +
          Math.max(key.length, ...rows.map((r) => String(r[key] ?? "").length))
      ),
    }))
    XLSX.utils.book_append_sheet(book, sheet, name)
  }
  const data = XLSX.write(book, { bookType: "xlsx", type: "array" })
  void saveFile(new Blob([data]), fileName)
}
