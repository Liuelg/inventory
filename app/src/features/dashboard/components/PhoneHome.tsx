import { t } from "@/lib/i18n"
import { Link } from "react-router-dom"

import { Skeleton } from "@/components/ui/skeleton"
import { useDailySales } from "@/features/dashboard/hooks"
import { LOW_STOCK_LIMIT, type DailySalesRow } from "@/features/dashboard/types"
import { formatDate } from "@/lib/date"
import { formatAmount, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

const CURRENCIES = [
  { code: "birr", label: t("Birr") },
  { code: "usd", label: "USD" },
  { code: "eur", label: "EUR" },
  { code: "gbp", label: "GBP" },
  { code: "visa", label: t("Visa") },
] as const

const isLow = (row: DailySalesRow) => row.productsInStock <= LOW_STOCK_LIMIT

/** What the store was paid, as it was paid: "62,350 Birr + 120 USD" */
function paidAmounts({ revenue, totalSales }: DailySalesRow) {
  if (!revenue) return `${formatAmount(totalSales)} USD`
  const paid = CURRENCIES.filter(({ code }) => revenue[code] > 0)
  if (paid.length === 0) return "0"
  return paid
    .map(({ code, label }) => `${formatAmount(revenue[code])} ${label}`)
    .join(" + ")
}

/** Today's revenue on a hang tag, tied to the bar above it */
function RevenueTag({
  total,
  storeCount,
  loading,
}: {
  total: number
  storeCount: number
  loading: boolean
}) {
  const amount = formatAmount(total)
  const today = formatDate(new Date(), {
    weekday: "long",
    month: "long",
    day: "numeric",
  })

  return (
    <section className="relative flex h-[clamp(9.75rem,24svh,13rem)] shrink-0 flex-col rounded-2xl p-6 hang-tag">
      {/* Saddle stitch along the edge */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)] overflow-visible"
      >
        <rect
          width="100%"
          height="100%"
          rx="9"
          fill="none"
          stroke="var(--muted-foreground)"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="6 5"
        />
      </svg>
      {/* Eyelet and cord. The cord runs up behind the top bar */}
      <svg
        aria-hidden
        viewBox="0 0 40 72"
        className="pointer-events-none absolute -top-5 right-4 h-[72px] w-10"
      >
        <circle cx="20" cy="50" r="9" fill="var(--muted-foreground)" />
        <circle
          cx="20"
          cy="50"
          r="9"
          fill="none"
          stroke="var(--foreground)"
          strokeOpacity="0.2"
        />
        <circle cx="20" cy="50" r="5.5" className="fill-background" />
        <g fill="none" strokeLinecap="round">
          <path
            d="M20 53C14 40 13 18 16 0M20 53C27 40 27 18 23 0"
            stroke="var(--background)"
            strokeOpacity="0.6"
            strokeWidth="3.5"
          />
          <path
            d="M20 53C14 40 13 18 16 0M20 53C27 40 27 18 23 0"
            stroke="var(--subtle-foreground)"
            strokeWidth="1.75"
          />
        </g>
      </svg>

      <h1 className="text-sm leading-5 font-medium text-subtle-foreground!">
        {t("Revenue today")}
      </h1>
      <div className="mt-auto">
        {loading ? (
          <Skeleton className="h-11 w-44" />
        ) : (
          <p className="flex items-baseline gap-2 font-mono font-medium tabular-nums">
            <span
              className={cn(
                "leading-none tracking-tight",
                amount.length > 9 ? "text-[34px]" : "text-[44px]"
              )}
            >
              {amount}
            </span>
            <span className="text-base text-muted-foreground">USD</span>
          </p>
        )}
        <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
          {today}
          {loading ? null : ` · ${plural(storeCount, "store")}`}
        </p>
      </div>
    </section>
  )
}

function Figure({
  label,
  value,
  loading,
  alert = false,
}: {
  label: string
  value: number
  loading: boolean
  alert?: boolean
}) {
  return (
    <div className="flex flex-1 flex-col-reverse gap-1 border-l border-border pl-4 first:border-0 first:pl-0">
      <dt className="text-[13px] leading-4 text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "font-mono text-2xl leading-7 font-medium tabular-nums",
          alert && "text-destructive"
        )}
      >
        {loading ? <Skeleton className="h-7 w-10" /> : formatAmount(value)}
      </dd>
    </div>
  )
}

function StoreRow({
  row,
  best,
  leads,
}: {
  row: DailySalesRow
  best: number
  leads: boolean
}) {
  return (
    <li className="flex max-h-24 min-h-[72px] flex-1 border-t border-border">
      <Link
        to={`/stores/${row.store._id}`}
        className="flex min-w-0 flex-1 flex-col justify-center gap-2 rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-muted/60"
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-16 truncate text-[15px] leading-5 font-medium">
            {row.store.name}
          </span>
          <span className="text-right font-mono text-sm leading-5 font-medium tabular-nums">
            {paidAmounts(row)}
          </span>
        </span>
        {/* Against the best store, so the order and the gap read at a glance */}
        <span aria-hidden className="h-1 overflow-hidden rounded-full bg-muted">
          <span
            className={cn(
              "block h-full rounded-full",
              leads ? "bg-brand" : "bg-muted-foreground/60"
            )}
            style={{
              width: `${best > 0 ? (row.totalSales / best) * 100 : 0}%`,
            }}
          />
        </span>
        <span className="flex justify-between gap-3 text-[13px] leading-4 text-muted-foreground tabular-nums">
          <span className="truncate">
            {row.transactions === 0
              ? t("No sales yet")
              : `${plural(row.transactions, "order")} · ${plural(row.itemsSold, "item")}`}
          </span>
          <span className={cn("shrink-0", isLow(row) && "text-destructive")}>
            {isLow(row)
              ? t("Only {0} left", formatAmount(row.productsInStock))
              : t("{0} in stock", formatAmount(row.productsInStock))}
          </span>
        </span>
      </Link>
    </li>
  )
}

/** Today at a glance, on one screen */
export function PhoneHome() {
  const { data, isLoading } = useDailySales()
  const rows = [...(data ?? [])].sort((a, b) => b.totalSales - a.totalSales)
  const sum = (pick: (row: DailySalesRow) => number) =>
    rows.reduce((total, row) => total + pick(row), 0)
  const lowStock = rows.filter(isLow).length
  const best = rows[0]?.totalSales ?? 0

  return (
    <div className="flex phone-fill min-w-0 flex-col gap-5">
      <RevenueTag
        total={sum((row) => row.totalSales)}
        storeCount={rows.length}
        loading={isLoading}
      />

      <dl className="flex shrink-0 px-1">
        <Figure
          label={t("Orders")}
          value={sum((row) => row.transactions)}
          loading={isLoading}
        />
        <Figure
          label={t("Items sold")}
          value={sum((row) => row.itemsSold)}
          loading={isLoading}
        />
        <Figure
          label={lowStock === 1 ? t("Store low") : t("Stores low")}
          value={lowStock}
          loading={isLoading}
          alert={lowStock > 0}
        />
      </dl>

      <section className="flex min-h-48 flex-1 flex-col">
        <h2 className="shrink-0 px-1 pb-2 text-[13px] leading-5 font-medium text-subtle-foreground">
          {t("Stores today")}
        </h2>
        {isLoading ? (
          <div role="status" aria-label={t("Loading")} className="px-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex h-[72px] flex-col justify-center gap-3 border-t border-border"
              >
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="border-t border-border px-1 py-4 text-sm text-muted-foreground">
            {t("Stores you add appear here")}
          </p>
        ) : (
          // With more stores than fit, only this list scrolls
          <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-1">
            {rows.map((row, index) => (
              <StoreRow
                key={row.store._id}
                row={row}
                best={best}
                leads={index === 0}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
