import * as XLSX from "xlsx"
import { saveFile } from "@/lib/native"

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
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

/** A moment as "Nov 5, 2026" where the person is; `withTime` adds the time. */
export function formatMoment(moment?: string | null, withTime = false) {
  if (!moment) return "–"
  return new Date(moment).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime && { hour: "numeric", minute: "2-digit" }),
  })
}

/** "2026-11" as "November 2026". */
export function formatPeriod(period: string) {
  return new Date(`${period}-01T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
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
