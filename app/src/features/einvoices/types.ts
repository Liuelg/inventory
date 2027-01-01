export type EInvoiceStatus =
  | "pending"
  | "submitting"
  | "registered"
  | "rejected"
  | "cancel_requested"
  | "cancelled"

export const EINVOICE_LABELS: Record<EInvoiceStatus, string> = {
  pending: "Waiting",
  submitting: "Sending",
  registered: "Registered",
  rejected: "Needs fixing",
  cancel_requested: "Cancelling",
  cancelled: "Cancelled",
}

export type EInvoiceSummary = {
  _id: string
  sale: string
  status: EInvoiceStatus
  isTest: boolean
  dueAt: string
  lastError?: string | null
}

export type EInvoiceLine = {
  lineNumber: number
  description: string
  quantity: number
  taxType: string
  vatRate: number
  netAmount: number
  vatAmount: number
  totalAmount: number
}

export type EInvoiceDocument = {
  invoiceNumber: string
  issuedAt: string
  currency: string
  seller: {
    legalName: string
    tin: string
    vatNumber: string
    address: string
    phone: string
    branchName: string
  }
  buyer: { name: string; tin: string }
  cashier: string
  /** Left out of the list endpoint */
  lines?: EInvoiceLine[]
  totals: { net: number; vat: number; gross: number }
}

export type EInvoice = EInvoiceSummary & {
  invoiceNumber: string
  store: { _id: string; name: string; code: string } | null
  document: EInvoiceDocument | null
  irn?: string
  rrn?: string
  qr?: string
  issuedAt: string
  registeredAt?: string
  attempts: number
  cancelReason?: string
}

export type EInvoicingStatus = {
  enabled: boolean
  isTest: boolean
  provider: string
  myStoreEnabled: boolean
  stores: string[]
}

export type TaxSettingsPayload = {
  legalName: string
  tin: string
  vatNumber: string
  address: string
  phone: string
  vatRate: number
  pricesIncludeVat: boolean
  stores: string[]
}

export type TaxSettings = TaxSettingsPayload & {
  missing: string[]
  products: { taxable: number; nonTaxable: number }
}
