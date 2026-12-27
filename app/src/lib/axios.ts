import { t } from "@/lib/i18n"
export const api = {
  async request<T>(path: string, options?: RequestInit): Promise<T> {
    const baseURL = import.meta.env.VITE_API_URL ?? ""
    const response = await fetch(`${baseURL}${path}`, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      ...options,
    })

    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      const message =
        payload?.message ||
        payload?.error ||
        t("Request failed: {0}", response.status)
      throw new Error(t(message))
    }

    return payload as T
  },
}
