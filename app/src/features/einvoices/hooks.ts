import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { useAuthSession } from "@/hooks/use-auth-session"
import { einvoiceApi } from "./api"
import type { EInvoice, TaxSettings, TaxSettingsPayload } from "./types"

function isInProgress(invoice?: EInvoice) {
  return invoice?.status === "pending" || invoice?.status === "submitting"
}

export function useEInvoicingStatus(enabled = true) {
  const { data: session } = useAuthSession()
  return useQuery({
    queryKey: ["einvoices", "status", session?.id],
    queryFn: einvoiceApi.status,
    enabled: enabled && !!session,
    staleTime: 5 * 60 * 1000,
  })
}

export function useEInvoices(enabled: boolean) {
  return useQuery({
    queryKey: ["einvoices", "list"],
    queryFn: einvoiceApi.list,
    enabled,
    refetchInterval: 30_000,
  })
}

export function useSaleInvoice(saleId: string | null) {
  return useQuery({
    queryKey: ["einvoices", "sale", saleId],
    queryFn: () => einvoiceApi.bySale(saleId!),
    enabled: !!saleId,
    refetchInterval: (query) => (isInProgress(query.state.data) ? 3000 : false),
  })
}

function refreshInvoices(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["einvoices"] })
  qc.invalidateQueries({ queryKey: ["sales"] })
}

export function useRetryInvoice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: einvoiceApi.retry,
    meta: { quiet: true },
    onSuccess: () => refreshInvoices(qc),
  })
}

export function useCancelInvoice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      einvoiceApi.cancel(id, reason),
    onSuccess: () => refreshInvoices(qc),
  })
}

export function useTaxSettings(enabled: boolean) {
  return useQuery({
    queryKey: ["einvoices", "settings"],
    queryFn: einvoiceApi.settings,
    enabled,
  })
}

function storeSettings(qc: QueryClient, settings: TaxSettings) {
  qc.setQueryData(["einvoices", "settings"], settings)
  qc.invalidateQueries({ queryKey: ["einvoices", "status"] })
  qc.invalidateQueries({ queryKey: ["products"] })
}

export function useSaveTaxSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: TaxSettingsPayload) =>
      einvoiceApi.saveSettings(payload),
    onSuccess: (settings) => storeSettings(qc, settings),
  })
}

export function useSetAllProductsTaxable() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: einvoiceApi.setAllProductsTaxable,
    onSuccess: (settings) => storeSettings(qc, settings),
  })
}
