import { language, t } from "@/lib/i18n"

export { formatDay, formatTime } from "@/lib/date"

/** A count of items beside "Products", which is the same word in Amharic */
export const ITEM_COUNT_LABEL = language === "am" ? t("Quantity") : "Items"

/** 26890 → "26,890", 12.5 → "12.50" */
export function formatAmount(value: number) {
  const digits = Number.isInteger(value) ? 0 : 2
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: 2,
  })
}

export function plural(count: number, one: string, many = `${one}s`) {
  const noun = language === "am" ? t(one) : count === 1 ? one : many
  return `${count.toLocaleString("en-US")} ${noun}`
}
