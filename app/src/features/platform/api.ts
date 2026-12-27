import type {
  CreateCompanyPayload,
  PlatformCompany,
  UpdateCompanyPayload,
} from "./types"
import { t } from "@/lib/i18n"

const API_BASE = import.meta.env.VITE_API_URL ?? ""
// Separate from the staff session: the owner is not a user of any company
const TOKEN_STORAGE_KEY = "owner_token"

export const getOwnerToken = () => localStorage.getItem(TOKEN_STORAGE_KEY)
export const clearOwnerToken = () => localStorage.removeItem(TOKEN_STORAGE_KEY)

export class OwnerSignedOutError extends Error {}

async function request<T>(
  path: string,
  method = "GET",
  body?: unknown
): Promise<T> {
  const token = getOwnerToken()
  const response = await fetch(`${API_BASE}/api/platform${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error(
      t("No connection to the server. Check the internet and try again.")
    )
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      payload?.message || t("Request failed: {0}", response.status)
    if (response.status === 401 && token) {
      clearOwnerToken()
      throw new OwnerSignedOutError(message)
    }
    throw new Error(t(message))
  }
  return payload as T
}

export const platformApi = {
  login: async (email: string, password: string) => {
    clearOwnerToken()
    const { token } = await request<{ token: string }>("/login", "POST", {
      email,
      password,
    })
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  },
  list: () => request<PlatformCompany[]>("/companies"),
  create: (payload: CreateCompanyPayload) =>
    request<PlatformCompany>("/companies", "POST", payload),
  update: (id: string, payload: UpdateCompanyPayload) =>
    request<PlatformCompany>(`/companies/${id}`, "PATCH", payload),
}
