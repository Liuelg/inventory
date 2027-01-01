import { fetcher, fetchFile } from "@/lib/api-client"
import type {
  Department,
  Employee,
  EmployeeDetail,
  EmployeeDocument,
  EmployeePayload,
  EmployeeRecord,
} from "./types"

const send = <T>(method: string, path: string, body?: unknown) =>
  fetcher<T>(`/api/hr${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

export const hrApi = {
  employees: () => fetcher<Employee[]>("/api/hr/employees"),
  employee: (id: string) => fetcher<EmployeeDetail>(`/api/hr/employees/${id}`),
  saveEmployee: (payload: Partial<EmployeePayload>, id?: string) =>
    id
      ? send<Employee>("PATCH", `/employees/${id}`, payload)
      : send<Employee>("POST", "/employees", payload),
  deleteEmployee: (id: string) => send("DELETE", `/employees/${id}`),
  addRecord: (id: string, record: Omit<EmployeeRecord, "_id">) =>
    send("POST", `/employees/${id}/records`, record),
  deleteRecord: (id: string, recordId: string) =>
    send("DELETE", `/employees/${id}/records/${recordId}`),

  documents: (id: string) =>
    fetcher<EmployeeDocument[]>(`/api/hr/employees/${id}/documents`),
  uploadDocument: (id: string, file: File) => {
    const body = new FormData()
    body.append("file", file)
    return fetcher(`/api/hr/employees/${id}/documents`, {
      method: "POST",
      body,
    })
  },
  document: (id: string, documentId: string) =>
    fetchFile(`/api/hr/employees/${id}/documents/${documentId}`),
  deleteDocument: (id: string, documentId: string) =>
    send("DELETE", `/employees/${id}/documents/${documentId}`),

  stores: () => fetcher<{ _id: string; name: string }[]>("/api/hr/stores"),

  departments: () => fetcher<Department[]>("/api/hr/departments"),
  saveDepartment: (name: string, id?: string) =>
    id
      ? send("PATCH", `/departments/${id}`, { name })
      : send("POST", "/departments", { name }),
  deleteDepartment: (id: string) => send("DELETE", `/departments/${id}`),
}
