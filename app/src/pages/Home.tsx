import { useState } from "react"
import { Link } from "react-router-dom"

import { DataTable, type ColumnDef } from "@/components/Table"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { MonthlySalesChart } from "@/features/dashboard/components/MonthlySalesChart"
import { PhoneHome } from "@/features/dashboard/components/PhoneHome"
import { useDailySales, useMonthlySales } from "@/features/dashboard/hooks"
import { LOW_STOCK_LIMIT, type DailySalesRow } from "@/features/dashboard/types"
import { useIsMobile } from "@/hooks/use-mobile"
import { t } from "@/lib/i18n"
import { formatDate } from "@/lib/date"
import { plural } from "@/lib/format"
import { cn } from "@/lib/utils"

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
    amount
  )
}

const REVENUE_CURRENCIES = [
  { code: "birr", label: t("Birr") },
  { code: "usd", label: "USD" },
  { code: "eur", label: "EUR" },
  { code: "gbp", label: "GBP" },
  { code: "visa", label: t("USD Visa") },
] as const

function Revenue({ row }: { row: DailySalesRow }) {
  const { revenue } = row
  const amounts = revenue
    ? REVENUE_CURRENCIES.map(({ code, label }) => ({
        label,
        amount: revenue[code],
      })).filter(({ amount }) => amount > 0)
    : [{ label: "USD", amount: row.totalSales }]

  if (amounts.length === 0) return "0"
  return (
    <ul className="grid justify-end gap-x-1.5 gap-y-0.5">
      {amounts.map(({ label, amount }) => (
        <li key={label} className="col-span-2 grid grid-cols-subgrid">
          <span>{formatCurrency(amount)}</span>
          <span className="text-left text-muted-foreground">{label}</span>
        </li>
      ))}
    </ul>
  )
}

const columns: ColumnDef<DailySalesRow>[] = [
  {
    header: t("Store"),
    cell: (row) => (
      <Link
        to={`/stores/${row.store._id}`}
        className="rounded-sm transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {row.store.name}
      </Link>
    ),
  },
  {
    header: t("Revenue"),
    cell: (row) => <Revenue row={row} />,
    className:
      "text-right font-mono text-[13px] whitespace-nowrap tabular-nums",
  },
  {
    header: t("Orders"),
    cell: (row) => row.transactions,
    className: "text-right font-mono text-[13px] tabular-nums",
  },
  {
    header: t("Items sold"),
    cell: (row) => row.itemsSold,
    className: "text-right font-mono text-[13px] tabular-nums",
  },
  {
    header: t("In stock"),
    cell: (row) => (
      <span className="inline-flex items-center justify-end gap-2">
        {row.productsInStock <= LOW_STOCK_LIMIT && (
          <span className="font-sans text-xs text-destructive">{t("Low")}</span>
        )}
        {row.productsInStock}
      </span>
    ),
    className: "text-right font-mono text-[13px] tabular-nums",
  },
]

function Stat({
  label,
  value,
  note,
  loading,
  className,
  alert = false,
}: {
  label: string
  value: string
  note: string
  loading: boolean
  className?: string
  alert?: boolean
}) {
  return (
    <div className={cn("flex flex-col bg-card p-5 lg:p-6", className)}>
      <dt className="text-sm text-subtle-foreground">{label}</dt>
      <dd className="mt-3 font-mono text-[28px] leading-none font-medium tabular-nums">
        {loading ? <Skeleton className="h-7 w-16" /> : value}
      </dd>
      <p className="mt-auto flex items-center gap-1.5 pt-3 text-xs text-muted-foreground">
        {alert && (
          <span aria-hidden className="size-1.5 rounded-full bg-destructive" />
        )}
        {note}
      </p>
    </div>
  )
}

function OptionButton({
  selected,
  children,
  onClick,
}: {
  selected: boolean
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "h-7 rounded-md px-2.5 text-xs transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:px-3",
        selected
          ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] dark:bg-white/10"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}

function Segmented({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div
      className="inline-flex gap-0.5 rounded-lg bg-muted p-0.5"
      role="group"
      aria-label={label}
    >
      {children}
    </div>
  )
}

export function Home() {
  return useIsMobile() ? <PhoneHome /> : <DesktopHome />
}

function DesktopHome() {
  const { data: rows, isLoading } = useDailySales()
  const { data: monthlySales, isLoading: monthlySalesLoading } =
    useMonthlySales()
  const [comparison, setComparison] = useState<"stores" | "products">("stores")
  const [period, setPeriod] = useState<3 | 6 | 12>(12)

  const data = [...(rows ?? [])].sort((a, b) => b.totalSales - a.totalSales)
  const totalSales = data.reduce((sum, row) => sum + row.totalSales, 0)
  const totalOrders = data.reduce((sum, row) => sum + row.transactions, 0)
  const totalItems = data.reduce((sum, row) => sum + row.itemsSold, 0)
  const lowStock = data.filter(
    (row) => row.productsInStock <= LOW_STOCK_LIMIT
  ).length
  const storeCount = plural(data.length, "store")
  const today = formatDate(new Date(), {
    weekday: "long",
    month: "long",
    day: "numeric",
  })

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header>
        <p className="text-sm text-muted-foreground">{t("Overview")}</p>
        <h1 className="mt-1 text-[28px] leading-tight font-medium">{today}</h1>
      </header>

      <Card className="gap-0 py-0 shadow-none ring-1 ring-border">
        <dl className="grid grid-cols-2 gap-px bg-border lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <div className="col-span-2 flex flex-col bg-card p-5 lg:col-span-1 lg:p-6">
            <dt className="text-sm text-subtle-foreground">
              {t("Revenue today")}
            </dt>
            <dd className="mt-3 font-mono text-[44px] leading-none font-medium tabular-nums sm:text-5xl">
              {isLoading ? (
                <Skeleton className="h-11 w-40 sm:h-12" />
              ) : (
                formatCurrency(totalSales)
              )}
            </dd>
            <div className="mt-auto flex items-center gap-3 pt-4">
              <span aria-hidden className="stitch w-10" />
              <p className="text-xs text-muted-foreground">
                {isLoading
                  ? t("Loading stores")
                  : t("USD equivalent · across {0}", storeCount)}
              </p>
            </div>
          </div>
          <Stat
            label={t("Orders")}
            value={totalOrders.toLocaleString()}
            note={t("Transactions today")}
            loading={isLoading}
          />
          <Stat
            label={t("Items sold")}
            value={totalItems.toLocaleString()}
            note={t("Units across all stores")}
            loading={isLoading}
          />
          <Stat
            label={t("Low stock")}
            value={lowStock.toString()}
            note={
              lowStock > 0
                ? `${lowStock === 1 ? "Store has" : "Stores have"} ${LOW_STOCK_LIMIT} or fewer products`
                : t("No store is running low")
            }
            loading={isLoading}
            alert={lowStock > 0}
            className="col-span-2 lg:col-span-1"
          />
        </dl>
      </Card>

      <Card className="min-w-0 gap-0 py-0 shadow-none ring-1 ring-border">
        <div className="p-5 lg:p-6">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-medium">{t("Monthly revenue")}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {t("Last {0} months · USD equivalent", period)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented label={t("Compare revenue by")}>
                <OptionButton
                  selected={comparison === "stores"}
                  onClick={() => setComparison("stores")}
                >
                  {t("Stores")}
                </OptionButton>
                <OptionButton
                  selected={comparison === "products"}
                  onClick={() => setComparison("products")}
                >
                  {t("Top 5 products")}
                </OptionButton>
              </Segmented>
              <Segmented label={t("Choose monthly sales period")}>
                {([12, 6, 3] as const).map((value) => (
                  <OptionButton
                    key={value}
                    selected={period === value}
                    onClick={() => setPeriod(value)}
                  >
                    {value}M
                  </OptionButton>
                ))}
              </Segmented>
            </div>
          </div>
          <MonthlySalesChart
            data={monthlySales}
            mode={comparison}
            period={period}
            isLoading={monthlySalesLoading}
          />
        </div>
      </Card>

      <Card className="gap-0 py-0 shadow-none ring-1 ring-border">
        <div className="border-b border-border px-5 py-4 lg:px-6">
          <h2 className="text-base font-medium">{t("Stores today")}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {isLoading
              ? t("Loading")
              : lowStock > 0
                ? `${lowStock} of ${storeCount} ${lowStock === 1 ? "is" : "are"} running low on stock`
                : `All ${storeCount} are well stocked`}
          </p>
        </div>
        <DataTable
          data={data}
          columns={columns}
          keyExtractor={(row) => row.store._id}
          loading={isLoading}
          emptyMessage={t("No sales recorded today")}
          containerClassName="rounded-none border-0 bg-transparent [&_td:first-child]:pl-5 [&_td:last-child]:pr-5 [&_th:first-child]:pl-5 [&_th:last-child]:pr-5 lg:[&_td:first-child]:pl-6 lg:[&_td:last-child]:pr-6 lg:[&_th:first-child]:pl-6 lg:[&_th:last-child]:pr-6"
        />
      </Card>
    </div>
  )
}
