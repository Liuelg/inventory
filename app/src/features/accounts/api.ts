import { fetcher } from "@/lib/api-client"
import type {
  AccountUser,
  CreateAccountPayload,
  UpdateAccountPayload,
} from "./types"

export const accountApi = {
  list: () => fetcher<AccountUser[]>("/api/users"),

  create: (payload: CreateAccountPayload) =>
    fetcher<{ token: string; user: AccountUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateAccountPayload) =>
    fetcher<AccountUser>(`/api/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  link: (id: string, employee: string) =>
    fetcher(`/api/users/${id}/link`, {
      method: "POST",
      body: JSON.stringify({ employee }),
    }),

  delete: (id: string) =>
    fetcher<{ message: string; deletedUser: AccountUser }>(`/api/users/${id}`, {
      method: "DELETE",
    }),
}
