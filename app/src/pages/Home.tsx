import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"

import { DataTable, type ColumnDef } from "@/components/Table"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { MonthlySalesChart } from "@/features/dashboard/components/MonthlySalesChart"
import { useDailySales, useMonthlySales } from "@/features/dashboard/hooks"
import type { DailySalesRow } from "@/features/dashboard/types"
import { useIsMobile } from "@/hooks/use-mobile"
import { formatAmount, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

const LOW_STOCK_LIMIT = 10

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
    amount
  )
}

const REVENUE_CURRENCIES = [
  { code: "birr", label: "Birr" },
  { code: "usd", label: "USD" },
  { code: "eur", label: "EUR" },
  { code: "gbp", label: "GBP" },
  { code: "visa", label: "USD Visa" },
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
    header: "Store",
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
    header: "Revenue",
    cell: (row) => <Revenue row={row} />,
    className:
      "text-right font-mono text-[13px] whitespace-nowrap tabular-nums",
  },
  {
    header: "Orders",
    cell: (row) => row.transactions,
    className: "text-right font-mono text-[13px] tabular-nums",
  },
  {
    header: "Items sold",
    cell: (row) => row.itemsSold,
    className: "text-right font-mono text-[13px] tabular-nums",
  },
  {
    header: "In stock",
    cell: (row) => (
      <span className="inline-flex items-center justify-end gap-2">
        {row.productsInStock <= LOW_STOCK_LIMIT && (
          <span className="font-sans text-xs text-destructive">Low</span>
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
  mobileNote,
}: {
  label: string
  value: string
  note: string
  loading: boolean
  className?: string
  alert?: boolean
  /** Shorter note for phones; without one the note is left out there */
  mobileNote?: string
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col bg-card px-4 py-3 md:p-5 lg:p-6",
        className
      )}
    >
      <dt className="text-[13px] text-subtle-foreground md:text-sm">{label}</dt>
      <dd className="mt-2 font-mono text-[22px] leading-none font-medium tabular-nums md:mt-3 md:text-[28px]">
        {loading ? <Skeleton className="h-7 w-16" /> : value}
      </dd>
      <p
        className={cn(
          "mt-auto flex items-center gap-1.5 pt-3 text-xs text-muted-foreground max-md:pt-2",
          !mobileNote && "max-md:sr-only"
        )}
      >
        {alert && (
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full bg-destructive"
          />
        )}
        <span className="max-md:hidden">{note}</span>
        <span className="md:hidden">{mobileNote ?? note}</span>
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

function MonthlyRevenue() {
  const { data, isLoading } = useMonthlySales()
  const [comparison, setComparison] = useState<"stores" | "products">("stores")
  const [period, setPeriod] = useState<3 | 6 | 12>(12)

  return (
    <Card className="min-w-0 gap-0 py-0 shadow-none ring-1 ring-border">
      <div className="p-5 lg:p-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-medium">Monthly revenue</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Last {period} months · USD equivalent
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented label="Compare revenue by">
              <OptionButton
                selected={comparison === "stores"}
                onClick={() => setComparison("stores")}
              >
                Stores
              </OptionButton>
              <OptionButton
                selected={comparison === "products"}
                onClick={() => setComparison("products")}
              >
                Products
              </OptionButton>
            </Segmented>
            <Segmented label="Choose monthly sales period">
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
          data={data}
          mode={comparison}
          period={period}
          isLoading={isLoading}
        />
      </div>
    </Card>
  )
}

export function Home() {
  const navigate = useNavigate()
  const { data: rows, isLoading } = useDailySales()
  const isMobile = useIsMobile()

  const data = [...(rows ?? [])].sort((a, b) => b.totalSales - a.totalSales)
  const totalSales = data.reduce((sum, row) => sum + row.totalSales, 0)
  const totalOrders = data.reduce((sum, row) => sum + row.transactions, 0)
  const totalItems = data.reduce((sum, row) => sum + row.itemsSold, 0)
  const lowStock = data.filter(
    (row) => row.productsInStock <= LOW_STOCK_LIMIT
  ).length
  const storeCount = `${data.length} store${data.length === 1 ? "" : "s"}`
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  })

  const shortDate = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  })

  return (
    <div className="flex phone-fill min-w-0 flex-col gap-4 md:gap-6">
      <header className="max-md:sr-only">
        <p className="text-sm text-muted-foreground">Overview</p>
        <h1 className="mt-1 text-[28px] leading-tight font-medium">{today}</h1>
      </header>

      <Card className="shrink-0 gap-0 py-0 shadow-none ring-1 ring-border">
        <dl className="grid grid-cols-3 gap-px bg-border lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <div className="col-span-3 flex flex-col bg-card p-4 md:p-5 lg:col-span-1 lg:p-6">
            <dt className="flex justify-between gap-3 text-sm text-subtle-foreground">
              Revenue today
              <span aria-hidden className="text-muted-foreground md:hidden">
                {shortDate}
              </span>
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
                  ? "Loading stores"
                  : `USD equivalent · across ${storeCount}`}
              </p>
            </div>
          </div>
          <Stat
            label="Orders"
            value={totalOrders.toLocaleString()}
            note="Transactions today"
            loading={isLoading}
          />
          <Stat
            label="Items sold"
            value={totalItems.toLocaleString()}
            note="Units across all stores"
            loading={isLoading}
          />
          <Stat
            label="Low stock"
            value={lowStock.toString()}
            note={
              lowStock > 0
                ? `${lowStock === 1 ? "Store has" : "Stores have"} ${LOW_STOCK_LIMIT} or fewer products`
                : "No store is running low"
            }
            loading={isLoading}
            alert={lowStock > 0}
            mobileNote={lowStock > 0 ? "Restock" : undefined}
          />
        </dl>
      </Card>

      {/* The phone home is a glance at today, on one screen */}
      {isMobile ? null : <MonthlyRevenue />}

      <Card
        className={cn(
          "gap-0 py-0 shadow-none ring-1 ring-border",
          // Keeps two rows visible when the screen is very short
          data.length > 2 && "max-md:min-h-48"
        )}
      >
        <div className="border-b border-border px-4 py-3 md:px-5 md:py-4 lg:px-6">
          <h2 className="text-base font-medium">Stores today</h2>
          <p className="mt-0.5 text-sm text-muted-foreground max-md:hidden">
            {isLoading
              ? "Loading"
              : lowStock > 0
                ? `${lowStock} of ${storeCount} ${lowStock === 1 ? "is" : "are"} running low on stock`
                : `All ${storeCount} are well stocked`}
          </p>
        </div>
        {/* With more stores than fit, only this list scrolls */}
        <div
          className={cn(
            "max-md:min-h-0 max-md:overflow-y-auto max-md:overscroll-contain max-md:px-4 max-md:[&_ul>li:last-child]:border-b-0",
            data.length === 0 && "max-md:py-4"
          )}
        >
          <DataTable
            data={data}
            columns={columns}
            keyExtractor={(row) => row.store._id}
            loading={isLoading}
            emptyMessage="No stores yet"
            mobileRow={(row) => ({
              name: row.store.name,
              title: row.store.name,
              detail: `${plural(row.transactions, "order")} · ${plural(row.itemsSold, "item")} sold`,
              value: <Revenue row={row} />,
              note:
                row.productsInStock <= LOW_STOCK_LIMIT ? (
                  <span className="text-destructive">
                    Low, {row.productsInStock} left
                  </span>
                ) : (
                  `${formatAmount(row.productsInStock)} in stock`
                ),
              onPress: () => navigate(`/stores/${row.store._id}`),
            })}
            containerClassName="rounded-none border-0 bg-transparent [&_td:first-child]:pl-5 [&_td:last-child]:pr-5 [&_th:first-child]:pl-5 [&_th:last-child]:pr-5 lg:[&_td:first-child]:pl-6 lg:[&_td:last-child]:pr-6 lg:[&_th:first-child]:pl-6 lg:[&_th:last-child]:pr-6"
          />
        </div>
      </Card>
    </div>
  )
}
