import type { AssignableRole } from "@/features/accounts/types"
import { t } from "@/lib/i18n"

export type Department = { _id: string; name: string; employees: number }

export type ContractType =
  | "permanent"
  | "fixed_term"
  | "part_time"
  | "probation"

export const CONTRACT_LABELS: Record<ContractType, string> = {
  permanent: t("Permanent"),
  fixed_term: t("Fixed term"),
  part_time: t("Part time"),
  probation: t("Probation"),
}

export type RecordType =
  | "promotion"
  | "salary_change"
  | "leave"
  | "training"
  | "warning"
  | "note"

export const RECORD_LABELS: Record<RecordType, string> = {
  note: t("Note"),
  promotion: t("Promotion"),
  salary_change: t("Salary change"),
  leave: t("Leave"),
  training: t("Training"),
  warning: t("Warning"),
}

export type Allowance = { name: string; amount: number; taxable: boolean }

export type Employee = {
  _id: string
  employeeNo: string
  name: string
  gender?: "male" | "female"
  phone?: string
  email?: string
  address?: string
  emergencyContact?: string
  department?: { _id: string; name: string }
  position?: string
  contractType: ContractType
  startDate: string
  contractEnd?: string
  status: "active" | "left"
  endDate?: string
  /** For their account. Without one they don't sign in */
  role?: AssignableRole
  store?: { _id: string; name: string }
  baseSalary: number
  allowances: Allowance[]
  hasPension: boolean
  tin?: string
  pensionNo?: string
  bankName?: string
  bankAccount?: string
}

export type EmployeeRecord = {
  _id: string
  date: string
  type: RecordType
  note: string
  createdBy?: string
}

export type EmployeeDocument = {
  _id: string
  name: string
  type: string
  size: number
  uploadedBy?: string
  createdAt: string
}

export type EmployeeDetail = Employee & {
  records: EmployeeRecord[]
  hasAccount: boolean
}

export type EmployeePayload = Omit<
  Employee,
  "_id" | "department" | "role" | "store"
> & {
  department?: string
  role?: string
  store?: string
}
