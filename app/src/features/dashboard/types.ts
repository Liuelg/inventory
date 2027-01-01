import type { CurrencyCode } from "@/features/currency/types"

/** A store with this many items or fewer needs restocking */
export const LOW_STOCK_LIMIT = 10

export type DashboardStore = {
  _id: string
  name: string
  address: string
}

export type DailySalesRow = {
  store: DashboardStore
  /** USD equivalent */
  totalSales: number
  /** Amounts as paid, per currency. Missing on servers not yet updated. */
  revenue?: Record<CurrencyCode, number>
  transactions: number
  itemsSold: number
  productsInStock: number
}

export type MonthlySalesSeries = {
  id: string
  name: string
  values: number[]
}

export type MonthlySalesData = {
  months: { key: string; label: string }[]
  stores: MonthlySalesSeries[]
  products: MonthlySalesSeries[]
}

export type StoreSaleItem = {
  name: string
  quantity: number
  price: number
}

export type StoreSale = {
  _id: string
  invoiceNumber: string
  customerName?: string
  salesName?: string
  totalAmount: number
  items: StoreSaleItem[]
  processedBy: string
  date_time: string
}

export type StoreRemainingProduct = {
  storeItemId: string
  product: {
    _id: string
    name: string
    code?: string
    category: string
    image?: string | null
    price?: { amount?: number; currency?: string }
  }
  quantity: number
  price: number
  group?: {
    _id: string
    name: string
    image?: string | null
  } | null
}

export type StoreDailyDetail = {
  store: DashboardStore
  todaySales: {
    totalSales: number
    transactions: number
    itemsSold: number
  }
  sales: StoreSale[]
  remainingProducts: StoreRemainingProduct[]
}
