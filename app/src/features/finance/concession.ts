import type { ConcessionReport } from "./types"

/**
 * What is owed to the airport: a share of the month's sales (the concession)
 * above the monthly guaranteed amount (MAG), and the MAG of the next month.
 * What is above the MAG by more than a third of it earns the discount.
 * Amounts are only rounded when shown, as in the spreadsheet this comes from.
 */
export function workOutConcession(r: ConcessionReport) {
  const vat = r.vatRate / 100
  const share = r.salesBeforeVat * (r.concessionRate / 100)
  const aboveMag = Math.max(share - r.mag, 0)
  const discountFrom = r.mag / 3
  const discount = Math.max(aboveMag - discountFrom, 0) * (r.discountRate / 100)
  const concession = aboveMag - discount
  const concessionVat = concession * vat
  const magVat = r.mag * vat
  return {
    share,
    discountFrom,
    discount,
    concession,
    concessionVat,
    concessionTotal: concession + concessionVat,
    magVat,
    magTotal: r.mag + magVat,
    total: concession + concessionVat + r.mag + magVat,
  }
}

export function nextMonth(month: string) {
  const [year, number] = month.split("-").map(Number)
  return new Date(Date.UTC(year, number)).toISOString().slice(0, 7)
}
