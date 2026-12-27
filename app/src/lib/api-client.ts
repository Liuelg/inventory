import { clearAuthSession, getAuthToken } from "@/lib/auth"
import { t } from "@/lib/i18n"

const API_BASE = import.meta.env.VITE_API_URL ?? ""

export async function fetcher<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const token = getAuthToken()
  const headers = new Headers(options?.headers)
  if (!(options?.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  }).catch(() => {
    throw new Error(
      t("No connection to the server. Check the internet and try again.")
    )
  })
  const json = await res.json().catch(() => null)
  if (res.status === 401) {
    clearAuthSession()
  }
  if (!res.ok) {
    const message =
      json?.message || json?.error || t("Request failed: {0}", res.status)
    throw new Error(t(message))
  }
  return json
}
