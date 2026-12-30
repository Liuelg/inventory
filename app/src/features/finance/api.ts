import { fetcher, fetchFile } from "@/lib/api-client"
import type {
  ConcessionDraft,
  ConcessionReport,
  DateRange,
  EntryPayload,
  FinanceEntry,
  FinanceSummary,
} from "./types"

export const financeApi = {
  summary: ({ from, to }: DateRange) =>
    fetcher<FinanceSummary>(
      `/api/finance/summary?${new URLSearchParams({
        from,
        to,
        tzOffset: String(new Date().getTimezoneOffset()),
      })}`
    ),
  entries: ({ from, to }: DateRange) =>
    fetcher<FinanceEntry[]>(
      `/api/finance/entries?${new URLSearchParams({ from, to })}`
    ),
  /** The receipt goes along, so an expense is never saved without it. */
  saveEntry: (payload: EntryPayload, id?: string, receipt?: File) => {
    const body = new FormData()
    for (const [key, value] of Object.entries(payload)) {
      body.append(key, String(value ?? ""))
    }
    if (receipt) body.append("file", receipt)
    return fetcher<FinanceEntry>(`/api/finance/entries${id ? `/${id}` : ""}`, {
      method: id ? "PATCH" : "POST",
      body,
    })
  },
  receipt: (id: string) => fetchFile(`/api/finance/entries/${id}/receipt`),
  concession: (month: string) =>
    fetcher<ConcessionDraft>(`/api/finance/concessions/${month}`),
  saveConcession: ({ month, ...report }: ConcessionReport) =>
    fetcher<ConcessionDraft>(`/api/finance/concessions/${month}`, {
      method: "PUT",
      body: JSON.stringify(report),
    }),
  deleteEntry: (id: string) =>
    fetcher(`/api/finance/entries/${id}`, { method: "DELETE" }),
}
