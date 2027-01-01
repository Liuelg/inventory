export type TaxBracket = { upTo: number | null; rate: number }

export type PayrollSettings = {
  brackets: TaxBracket[]
  employeePension: number
  employerPension: number
  workingDays: number
}

export type SalaryAdvance = {
  _id: string
  employee: { _id: string; name: string; employeeNo: string } | null
  date: string
  amount: number
  monthlyRepayment: number
  repaid: number
  note?: string
}

/** What is typed in for one person and month. */
export type PayInputs = {
  unpaidDays: number
  overtime: number
  bonus: number
  otherDeduction: number
  /** null takes the advances' own monthly repayment */
  advanceOverride: number | null
  note?: string
}

export type PayLine = PayInputs & {
  _id: string
  employee: string
  employeeNo: string
  name: string
  department?: string
  position?: string
  tin?: string
  pensionNo?: string
  bankName?: string
  bankAccount?: string
  monthlySalary: number
  daysEmployed: number
  daysInMonth: number
  basic: number
  taxableAllowances: number
  otherAllowances: number
  gross: number
  taxable: number
  tax: number
  employeePension: number
  employerPension: number
  advance: number
  net: number
}

export type PayTotals = {
  employees: number
  gross: number
  tax: number
  employeePension: number
  employerPension: number
  advance: number
  otherDeduction: number
  net: number
  cost: number
}

export type RunStatus = "draft" | "approved" | "paid"

export type PayrollRunSummary = {
  _id: string
  period: string
  status: RunStatus
  totals: PayTotals
  createdBy?: string
  approvedBy?: string
  paidBy?: string
  paidOn?: string
  updatedAt: string
}

export type PayrollRun = PayrollRunSummary & {
  settings: PayrollSettings
  lines: PayLine[]
}
