import { today } from "@/lib/erp-format"
import type { DateRange } from "./types"

export const thisMonth = (): DateRange => ({
  from: `${today().slice(0, 7)}-01`,
  to: today(),
})

export const thisYear = (): DateRange => ({
  from: `${today().slice(0, 4)}-01-01`,
  to: today(),
})
