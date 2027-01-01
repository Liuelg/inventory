import { clearAuthSession, getAuthToken } from "@/lib/auth"
import { t } from "@/lib/i18n"

const API_BASE = import.meta.env.VITE_API_URL ?? ""

/** Sends a request as the signed-in user; throws what the server says is wrong. */
async function request(path: string, options?: RequestInit) {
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
  if (res.status === 401) {
    clearAuthSession()
  }
  if (!res.ok) {
    const json = await res.json().catch(() => null)
    const message =
      json?.message || json?.error || t("Request failed: {0}", res.status)
    throw new Error(t(message))
  }
  return res
}

export async function fetcher<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await request(path, options)
  return res.json().catch(() => null)
}

/** For files: a plain link can't open them, as it carries no sign-in. */
export async function fetchFile(path: string): Promise<Blob> {
  const res = await request(path)
  return res.blob()
}
