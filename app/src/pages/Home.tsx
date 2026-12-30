import { useState } from "react"

import { NUMBER_CELL, PageHeader, PANEL, RowLink } from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Skeleton } from "@/components/ui/skeleton"
import { MonthlySalesChart } from "@/features/dashboard/components/MonthlySalesChart"
import { useDailySales, useMonthlySales } from "@/features/dashboard/hooks"
import type { DailySalesRow } from "@/features/dashboard/types"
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
    value: (row) => row.store.name,
    cell: (row) => (
      <RowLink to={`/stores/${row.store._id}`}>{row.store.name}</RowLink>
    ),
  },
  {
    header: "Revenue",
    value: (row) => row.totalSales,
    cell: (row) => <Revenue row={row} />,
    className:
      "text-right font-sans text-[13px] whitespace-nowrap tabular-nums",
  },
  {
    header: "Orders",
    value: (row) => row.transactions,
    cell: (row) => row.transactions,
    className: NUMBER_CELL,
  },
  {
    header: "Items sold",
    value: (row) => row.itemsSold,
    cell: (row) => row.itemsSold,
    className: NUMBER_CELL,
  },
  {
    header: "In stock",
    value: (row) => row.productsInStock,
    cell: (row) => (
      <span className="inline-flex items-center justify-end gap-2">
        {row.productsInStock <= LOW_STOCK_LIMIT && (
          <span className="font-sans text-xs text-destructive">Low</span>
        )}
        {row.productsInStock}
      </span>
    ),
    className: NUMBER_CELL,
  },
]

/** One figure under today's revenue, on its own line. */
function Line({
  label,
  note,
  value,
  loading,
  alert = false,
}: {
  label: string
  note?: string
  value: number
  loading: boolean
  alert?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 text-sm">
      <dt className="min-w-0">
        {label}
        {note ? (
          <span className="block text-xs text-muted-foreground">{note}</span>
        ) : null}
      </dt>
      <dd className={cn("font-sans tabular-nums", alert && "text-destructive")}>
        {loading ? (
          <Skeleton className="h-5 w-10" />
        ) : (
          value.toLocaleString("en-US")
        )}
      </dd>
    </div>
  )
}

function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div
      className="flex h-9 gap-0.5 rounded-lg bg-muted p-1"
      role="group"
      aria-label={label}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-md px-2.5 text-[13px] whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring active:opacity-80",
            value === option.value
              ? "bg-card text-foreground ring-1 ring-border"
              : "text-subtle-foreground hover:text-foreground"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Home() {
  const { data: rows, isLoading, error, refetch } = useDailySales()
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
  const storeCount = `${data.length} store${data.length === 1 ? "" : "s"}`
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  })

  return (
    <div className="page-grid gap-y-6">
      <PageHeader title="Dashboard" description={today} />

      <div className="stagger page-row gap-y-4">
        <section
          className={cn(
            PANEL,
            "flex flex-col p-5 @2xl:col-span-5 @5xl:col-span-4"
          )}
        >
          <h2 className="text-base font-medium">Revenue today</h2>
          <div className="mt-3 font-sans text-[40px] leading-none font-medium tracking-tight break-words tabular-nums">
            {isLoading ? (
              <Skeleton className="h-10 w-40" />
            ) : (
              formatCurrency(totalSales)
            )}
          </div>
          <span aria-hidden className="mt-4 stitch w-10" />
          <p className="mt-3 text-sm text-muted-foreground">
            {isLoading
              ? "Loading stores"
              : `USD equivalent, across ${storeCount}`}
          </p>
          <dl className="mt-auto divide-y divide-border border-t border-border @max-2xl:mt-5">
            <Line label="Orders" value={totalOrders} loading={isLoading} />
            <Line label="Items sold" value={totalItems} loading={isLoading} />
            <Line
              label="Stores low on stock"
              note={`${LOW_STOCK_LIMIT} or fewer products left`}
              value={lowStock}
              loading={isLoading}
              alert={lowStock > 0}
            />
          </dl>
        </section>

        <section className={cn(PANEL, "p-5 @2xl:col-span-7 @5xl:col-span-8")}>
          <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div>
              <h2 className="text-base font-medium">Monthly revenue</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Last {period} months, USD equivalent
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Segmented
                label="Compare revenue by"
                value={comparison}
                onChange={setComparison}
                options={[
                  { value: "stores", label: "Stores" },
                  { value: "products", label: "Top 5 products" },
                ]}
              />
              <Segmented
                label="Months shown"
                value={period}
                onChange={setPeriod}
                options={[
                  { value: 12, label: "12 mo" },
                  { value: 6, label: "6 mo" },
                  { value: 3, label: "3 mo" },
                ]}
              />
            </div>
          </div>
          <MonthlySalesChart
            data={monthlySales}
            mode={comparison}
            period={period}
            isLoading={monthlySalesLoading}
          />
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-base font-medium">Stores today</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isLoading
              ? "Loading"
              : lowStock > 0
                ? `${lowStock} of ${storeCount} ${lowStock === 1 ? "is" : "are"} running low on stock`
                : `All ${storeCount} are well stocked`}
          </p>
        </div>
        <DataTable
          data={data}
          columns={columns}
          keyExtractor={(row) => row.store._id}
          error={error}
          onRetry={refetch}
          pageSize={false}
          loading={isLoading}
          emptyMessage="No sales recorded today"
          pinFirst
        />
      </section>
    </div>
  )
}
