import { fetcher } from "@/lib/api-client"
import type {
  EInvoice,
  EInvoicingStatus,
  TaxSettings,
  TaxSettingsPayload,
} from "./types"

const BASE = "/api/einvoices"

export const einvoiceApi = {
  status: () => fetcher<EInvoicingStatus>(`${BASE}/status`),
  list: () => fetcher<EInvoice[]>(BASE),
  bySale: (saleId: string) => fetcher<EInvoice>(`${BASE}/by-sale/${saleId}`),
  retry: (id: string) =>
    fetcher<EInvoice>(`${BASE}/${id}/retry`, { method: "POST" }),
  cancel: (id: string, reason: string) =>
    fetcher<EInvoice>(`${BASE}/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  settings: () => fetcher<TaxSettings>(`${BASE}/settings`),
  saveSettings: (payload: TaxSettingsPayload) =>
    fetcher<TaxSettings>(`${BASE}/settings`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  setAllProductsTaxable: (taxable: boolean) =>
    fetcher<TaxSettings>(`${BASE}/product-tax`, {
      method: "PUT",
      body: JSON.stringify({ taxable }),
    }),
}
