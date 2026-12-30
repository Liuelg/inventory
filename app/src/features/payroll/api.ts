import { fetcher } from "@/lib/api-client"
import type {
  PayInputs,
  PayrollRun,
  PayrollRunSummary,
  PayrollSettings,
  SalaryAdvance,
} from "./types"

const send = <T>(method: string, path: string, body?: unknown) =>
  fetcher<T>(`/api/payroll${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

export type AdvancePayload = {
  employee: string
  date: string
  amount: number
  monthlyRepayment: number
  note: string
}

export const payrollApi = {
  runs: () => fetcher<PayrollRunSummary[]>("/api/payroll/runs"),
  run: (id: string) => fetcher<PayrollRun>(`/api/payroll/runs/${id}`),
  createRun: (period: string) => send<PayrollRun>("POST", "/runs", { period }),
  refreshRun: (id: string) => send<PayrollRun>("POST", `/runs/${id}/refresh`),
  deleteRun: (id: string) => send("DELETE", `/runs/${id}`),
  updateLine: (id: string, employee: string, inputs: PayInputs) =>
    send<PayrollRun>("PATCH", `/runs/${id}/lines/${employee}`, inputs),
  approveRun: (run: PayrollRun) =>
    send("POST", `/runs/${run._id}/approve`, { updatedAt: run.updatedAt }),
  reopenRun: (id: string) => send("POST", `/runs/${id}/reopen`),
  payRun: (id: string, paidOn: string) =>
    send("POST", `/runs/${id}/pay`, { paidOn }),

  advances: () => fetcher<SalaryAdvance[]>("/api/payroll/advances"),
  addAdvance: (payload: AdvancePayload) => send("POST", "/advances", payload),
  deleteAdvance: (id: string) => send("DELETE", `/advances/${id}`),

  settings: () => fetcher<PayrollSettings>("/api/payroll/settings"),
  saveSettings: (settings: PayrollSettings) =>
    send<PayrollSettings>("PUT", "/settings", settings),
}
