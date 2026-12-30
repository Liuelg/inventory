export type AssignableRole = "sales" | "stock" | "hr" | "finance"

export const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  sales: "Sales (store)",
  stock: "Stock (warehouse)",
  hr: "HR",
  finance: "Finance (accountant)",
}

export type AccountUser = {
  _id: string
  name: string
  email?: string
  phone?: string
  role: string
  is_active?: boolean
  store?: string | { _id: string; name: string }
  /** Missing on the first admin and on accounts from before HR */
  employee?: { _id: string; employeeNo: string } | null
  createdAt?: string
}

export type CreateAccountPayload = {
  employee: string
  password: string
}

export type UpdateAccountPayload = { is_active: boolean }
