import { am } from "./am"

export type Language = "en" | "am"

export const LANGUAGES: { code: Language; name: string }[] = [
  { code: "en", name: "English" },
  { code: "am", name: "አማርኛ" },
]

const STORAGE_KEY = "language"

/** Fixed until the app reloads, so texts outside components can use t() too */
export const language: Language =
  localStorage.getItem(STORAGE_KEY) === "am" ? "am" : "en"

/** For names of days and months; see lib/date.ts for dates. Times and numbers stay as they are written in English. */
export const dateLocale = language === "am" ? "am-ET" : "en-US"

document.documentElement.lang = language

export function setLanguage(next: Language) {
  if (next === language) return
  localStorage.setItem(STORAGE_KEY, next)
  window.location.reload()
}

/**
 * The text in the chosen language. The English text is the key, and what has no
 * translation stays English: t("Only {0} left", 6)
 */
export function t(
  text: string,
  ...values: (string | number | null | undefined)[]
) {
  const translated = language === "am" ? (am[text] ?? text) : text
  return values.length === 0
    ? translated
    : translated.replace(/\{(\d)\}/g, (_, i) => String(values[Number(i)] ?? ""))
}
