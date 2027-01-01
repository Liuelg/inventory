import { formatDate } from "@/lib/date"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import type {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent"
import type { TooltipProps } from "recharts"
import { Skeleton } from "@/components/ui/skeleton"
import type { MonthlySalesData } from "../types"
import { t } from "@/lib/i18n"

const SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
]

type Props = {
  data?: MonthlySalesData
  mode: "stores" | "products"
  period: 3 | 6 | 12
  isLoading: boolean
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value)
}

function formatCompact(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)
}

function monthTitle(key: unknown) {
  if (typeof key !== "string") return t("Monthly sales")
  const [year, month] = key.split("-").map(Number)
  return formatDate(new Date(year, month - 1, 1), {
    month: "long",
    year: "numeric",
  })
}

function ChartTooltip({ active, payload }: TooltipProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null
  const rows = payload
    .map((entry) => ({
      name: String(entry.name),
      color: entry.color,
      value: Number(entry.value) || 0,
    }))
    .sort((a, b) => b.value - a.value)
  const total = rows.reduce((sum, row) => sum + row.value, 0)

  return (
    <div className="min-w-48 rounded-lg border border-border bg-popover p-3 text-xs text-popover-foreground shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
      <p className="mb-2 text-sm font-medium">
        {monthTitle(payload[0].payload?.key)}
      </p>
      <ul className="space-y-1">
        {rows.map((row) => (
          <li
            key={row.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-[2px]"
                style={{ backgroundColor: row.color }}
              />
              <span className="truncate text-subtle-foreground">
                {row.name}
              </span>
            </span>
            <span className="font-sans tabular-nums">
              {formatCurrency(row.value)}
            </span>
          </li>
        ))}
      </ul>
      {rows.length > 1 && (
        <p className="mt-2 flex justify-between gap-4 border-t border-border pt-2">
          <span>{t("Total")}</span>
          <span className="font-sans tabular-nums">
            {formatCurrency(total)}
          </span>
        </p>
      )}
    </div>
  )
}

type MonthTickProps = {
  x?: number
  y?: number
  payload?: { value: string }
}

/* Month label; the current month gets the saddle-stitch mark */
function MonthTick({
  x = 0,
  y = 0,
  payload,
  months,
  currentKey,
}: MonthTickProps & {
  months: Record<string, string | number>[]
  currentKey?: string
}) {
  const key = payload?.value
  const label = months.find((month) => month.key === key)?.month ?? key
  const isCurrent = key === currentKey
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        dy={14}
        textAnchor="middle"
        fontSize={11}
        fontFamily="var(--font-sans)"
        fill={isCurrent ? "var(--foreground)" : "var(--muted-foreground)"}
      >
        {label}
      </text>
      {isCurrent ? (
        <line
          x1={-8}
          x2={8}
          y1={24}
          y2={24}
          stroke="var(--brand)"
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      ) : null}
    </g>
  )
}

export function MonthlySalesChart({ data, mode, period, isLoading }: Props) {
  const allMonths = data?.months ?? []
  const months = allMonths.slice(-period)
  const periodTotal = (values: number[]) =>
    values.slice(-period).reduce((sum, value) => sum + value, 0)
  // Highest-earning series first, so the accent always marks the leader
  const ranked = [
    ...((mode === "stores" ? data?.stores : data?.products) ?? []),
  ].sort((a, b) => periodTotal(b.values) - periodTotal(a.values))
  const series = mode === "stores" ? ranked : ranked.slice(0, 5)
  const currentKey = months.at(-1)?.key
  const chartData = months.map((month) => {
    const monthIndex = allMonths.findIndex((item) => item.key === month.key)
    const row: Record<string, string | number> = {
      month: month.label,
      key: month.key,
    }
    for (const item of series ?? []) {
      row[item.id] = item.values[monthIndex] ?? 0
    }
    return row
  })

  if (isLoading) {
    return (
      <Skeleton
        aria-label={t("Loading monthly sales")}
        className="h-[280px] w-full rounded-lg sm:h-[320px]"
      />
    )
  }

  if (!series?.length) {
    return (
      <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
        {t("No monthly sales yet")}
      </div>
    )
  }

  return (
    <div className="h-[280px] w-full min-w-0 sm:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          barCategoryGap="24%"
          barGap={2}
        >
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="key"
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            interval={0}
            height={36}
            tick={(props: MonthTickProps) => (
              <MonthTick
                {...props}
                months={chartData}
                currentKey={currentKey}
              />
            )}
          />
          <YAxis
            width={44}
            tick={{
              fontSize: 11,
              fill: "var(--muted-foreground)",
              fontFamily: "var(--font-sans)",
            }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => formatCompact(value)}
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          />
          <Legend
            verticalAlign="bottom"
            height={28}
            iconType="square"
            iconSize={8}
            wrapperStyle={{ fontSize: 12 }}
            formatter={(value: string) => (
              <span className="mr-2 text-subtle-foreground">{value}</span>
            )}
          />
          {series.map((item, index) => (
            <Bar
              key={item.id}
              dataKey={item.id}
              name={item.name}
              fill={SERIES_COLORS[index % SERIES_COLORS.length]}
              radius={[3, 3, 0, 0]}
              maxBarSize={24}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
