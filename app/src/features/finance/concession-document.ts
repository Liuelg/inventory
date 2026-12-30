import { strFromU8, strToU8, unzipSync, zipSync } from "fflate"
import { nextMonth, workOutConcession } from "./concession"
import type { ConcessionReport } from "./types"

const TEXT = "word/document.xml"

const amount = (value: number, maximumFractionDigits = 2) =>
  value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits,
  })

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

function monthWords(month: string) {
  const [year, number] = month.split("-").map(Number)
  const name = new Date(Date.UTC(year, number - 1)).toLocaleDateString(
    "en-US",
    { timeZone: "UTC", month: "long" }
  )
  return { name: name.toUpperCase(), year: String(year) }
}

/** Fills in the airport's Word document; the template has {{names}} in it. */
export function fillConcessionDocument(
  template: Uint8Array,
  report: ConcessionReport
) {
  const sums = workOutConcession(report)
  const sales = monthWords(report.month)
  const paid = monthWords(nextMonth(report.month))
  const values: Record<string, string> = {
    business: report.businessName,
    machine: report.machineNumber,
    salesMonth: sales.name,
    salesYear: sales.year,
    paidMonth: paid.name,
    paidYear: paid.year,
    usd: amount(report.salesUsd, 3),
    withVat: amount(report.salesWithVat),
    beforeVat: amount(report.salesBeforeVat),
    concessionRate: String(report.concessionRate),
    discountRate: String(report.discountRate),
    vatRate: String(report.vatRate),
    mag: amount(report.mag),
    share: amount(sums.share),
    discount: amount(sums.discount),
    concession: amount(sums.concession),
    concessionVat: amount(sums.concessionVat),
    concessionTotal: amount(sums.concessionTotal),
    magVat: amount(sums.magVat),
    magTotal: amount(sums.magTotal),
    total: amount(sums.total),
  }
  const files = unzipSync(template)
  files[TEXT] = strToU8(
    strFromU8(files[TEXT]).replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
      escapeXml(values[name])
    )
  )
  return zipSync(files)
}
