import { useQuery, useQueryClient } from "@tanstack/react-query"
import { financeApi } from "./api"
import type { DateRange } from "./types"

const isComplete = ({ from, to }: DateRange) => !!from && !!to

export function useFinanceSummary(range: DateRange, enabled = true) {
  return useQuery({
    queryKey: ["finance", "summary", range],
    queryFn: () => financeApi.summary(range),
    enabled: enabled && isComplete(range),
    retry: false,
  })
}

export function useFinanceEntries(range: DateRange) {
  return useQuery({
    queryKey: ["finance", "entries", range],
    queryFn: () => financeApi.entries(range),
    enabled: isComplete(range),
    retry: false,
  })
}

export function useConcession(month: string) {
  return useQuery({
    queryKey: ["finance", "concession", month],
    queryFn: () => financeApi.concession(month),
    enabled: !!month,
    retry: false,
  })
}

export function useRefreshFinance() {
  const qc = useQueryClient()
  return () => {
    // Later months start with what was just saved, not with what they had
    qc.removeQueries({ queryKey: ["finance", "concession"], type: "inactive" })
    return qc.invalidateQueries({ queryKey: ["finance"] })
  }
}
