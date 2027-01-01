import { t } from "@/lib/i18n"
export type EntryKind = "expense" | "income"
export type PaymentMethod = "cash" | "bank" | "mobile" | "other"

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: t("Cash"),
  bank: t("Bank"),
  mobile: t("Mobile money"),
  other: t("Other"),
}

export type FinanceEntry = {
  _id: string
  kind: EntryKind
  date: string
  category: string
  description?: string
  amount: number
  paymentMethod: PaymentMethod
  party?: string
  reference?: string
  /** Missing on income, and on expenses from before receipts were asked for */
  receipt?: { name: string; type: string }
  createdBy?: string
}

export type EntryPayload = Omit<FinanceEntry, "_id" | "createdBy" | "receipt">

export type DateRange = { from: string; to: string }

type Named = { name: string; amount: number }
type MoneyTotals = {
  sales: number
  otherIncome: number
  expenses: number
  payroll: number
  net: number
}

export type FinanceSummary = DateRange & {
  totals: MoneyTotals
  months: (MoneyTotals & { period: string })[]
  salesByStore: Named[]
  incomeByCategory: Named[]
  expensesByCategory: Named[]
  unpaidPayroll: { _id: string; period: string; cost: number }[]
  salesWithoutRate: number
}

/** The airport's terms, typed once and kept from month to month */
type ConcessionTerms = {
  businessName: string
  machineNumber: string
  mag: number
  concessionRate: number
  discountRate: number
  vatRate: number
}

export type ConcessionReport = ConcessionTerms & {
  /** The month of the sales, YYYY-MM */
  month: string
  salesUsd: number
  salesWithVat: number
  salesBeforeVat: number
}

/** A month that isn't saved yet only has terms, and maybe not all of them. */
export type ConcessionDraft = Partial<ConcessionReport> & {
  month: string
  saved: boolean
}
