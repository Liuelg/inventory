import { useQuery, useQueryClient } from "@tanstack/react-query"
import { payrollApi } from "./api"

export function usePayrollRuns(enabled = true) {
  return useQuery({
    queryKey: ["payroll", "runs"],
    queryFn: payrollApi.runs,
    enabled,
  })
}

export function usePayrollRun(id: string) {
  return useQuery({
    queryKey: ["payroll", "runs", id],
    queryFn: () => payrollApi.run(id),
  })
}

export function useAdvances() {
  return useQuery({
    queryKey: ["payroll", "advances"],
    queryFn: payrollApi.advances,
  })
}

export function usePayrollSettings() {
  return useQuery({
    queryKey: ["payroll", "settings"],
    queryFn: payrollApi.settings,
  })
}

/** Call after any change. A paid payroll is an expense in Finance too. */
export function useRefreshPayroll() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["payroll"] }),
      qc.invalidateQueries({ queryKey: ["finance"] }),
    ])
}
