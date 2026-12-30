import { useQuery, useQueryClient } from "@tanstack/react-query"
import { hrApi } from "./api"

export function useEmployees(enabled = true) {
  return useQuery({
    queryKey: ["hr", "employees"],
    queryFn: hrApi.employees,
    enabled,
  })
}

export function useEmployee(id: string) {
  return useQuery({
    queryKey: ["hr", "employees", id],
    queryFn: () => hrApi.employee(id),
  })
}

export function useEmployeeDocuments(id: string) {
  return useQuery({
    queryKey: ["hr", "employees", id, "documents"],
    queryFn: () => hrApi.documents(id),
  })
}

export function useDepartments() {
  return useQuery({
    queryKey: ["hr", "departments"],
    queryFn: hrApi.departments,
  })
}

/** Only names: HR has no access to the stores themselves. */
export function useStoreNames() {
  return useQuery({ queryKey: ["hr", "stores"], queryFn: hrApi.stores })
}

/** Call after any change: employees, departments and accounts show each other. */
export function useRefreshHr() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["hr"] }),
      qc.invalidateQueries({ queryKey: ["accounts"] }),
    ])
}
