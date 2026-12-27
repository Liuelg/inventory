import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { platformApi } from "./api"
import type { CreateCompanyPayload, UpdateCompanyPayload } from "./types"

const COMPANIES_KEY = ["platform", "companies"]

export function useCompanies() {
  return useQuery({
    queryKey: COMPANIES_KEY,
    queryFn: platformApi.list,
    retry: false,
  })
}

export function useCreateCompany() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCompanyPayload) => platformApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: COMPANIES_KEY }),
  })
}

export function useUpdateCompany() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateCompanyPayload
    }) => platformApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: COMPANIES_KEY }),
  })
}
