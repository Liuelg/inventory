import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEmployees } from "@/features/hr/hooks"
import { accountApi } from "./api"
import type { CreateAccountPayload, UpdateAccountPayload } from "./types"

export function useAccounts(enabled = true) {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: () => accountApi.list(),
    enabled,
  })
}

/** Employees who work here and have no account yet. */
export function useEmployeesWithoutAccount() {
  const employees = useEmployees()
  const accounts = useAccounts()
  const taken = new Set(accounts.data?.map((a) => a.employee?._id))
  return {
    available: (employees.data ?? []).filter(
      (e) => e.status === "active" && !taken.has(e._id)
    ),
    hasEmployees: !!employees.data?.some((e) => e.status === "active"),
    isLoaded: !!employees.data && !!accounts.data,
    error: employees.error ?? accounts.error,
  }
}

export function useCreateAccount() {
  const qc = useQueryClient()

  return useMutation({
    // The form says so itself
    meta: { quiet: true },
    mutationFn: (payload: CreateAccountPayload) => accountApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounts"] }),
  })
}

export function useLinkAccount() {
  const qc = useQueryClient()

  return useMutation({
    // The form says so itself
    meta: { quiet: true },
    mutationFn: ({ id, employee }: { id: string; employee: string }) =>
      accountApi.link(id, employee),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ["accounts"] }),
        // The employee may have got details of the account
        qc.invalidateQueries({ queryKey: ["hr"] }),
      ]),
  })
}

export function useUpdateAccount() {
  const qc = useQueryClient()

  return useMutation({
    meta: { refused: "The account was not changed" },
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateAccountPayload
    }) => accountApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounts"] }),
  })
}

export function useDeleteAccount() {
  const qc = useQueryClient()

  return useMutation({
    meta: { refused: "The account was not deleted" },
    mutationFn: (id: string) => accountApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounts"] }),
  })
}
