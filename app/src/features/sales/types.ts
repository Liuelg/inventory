import type { Product } from "@/features/products/types"
import type { CurrencyRates } from "@/features/currency/types"
import type { EInvoiceSummary } from "@/features/einvoices/types"

export type SaleItem = {
  item_id: string | Product
  quantity: number
  eur: number
  usd: number
  birr: number
  visa: number
  gbp: number
  price?: number
  image?: string
  _id?: string
}

export type Sale = {
  _id: string
  items: SaleItem[]
  totalAmount: number
  rates?: CurrencyRates
  customerName?: string
  customerTin?: string
  einvoice?: EInvoiceSummary
  salesName?: string
  store: string | { _id: string; name?: string }
  processedBy: string | { _id: string; name?: string; email?: string }
  date_time: string
  invoiceNumber: string
  remarks?: string
  createdAt?: string
  updatedAt?: string
}

export type SaleLineItemRow = {
  _id: string
  sale: Sale
  item: SaleItem
}

export type SalePayload = {
  items: Omit<SaleItem, "_id">[]
  totalAmount: number
  customerName?: string
  customerTin?: string
  clientRef?: string
  date_time?: string
  store?: string
  remarks?: string
}

