import { useState } from "react"
import {
  AmountList,
  ErrorText,
  FIGURE,
  PageHeader,
  PANEL,
} from "@/components/erp"
import { Skeleton } from "@/components/ui/skeleton"
import { money } from "@/lib/erp-format"
import { cn } from "@/lib/utils"
import { RangePicker } from "../components/RangePicker"
import { SummaryNotes } from "../components/SummaryNotes"
import { useFinanceSummary } from "../hooks"
import { thisMonth } from "../range"
import type { FinanceSummary } from "../types"
import { t } from "@/lib/i18n"

/** Reads like a statement: what came in, what went out, what is left. */
function Statement({ summary }: { summary: FinanceSummary }) {
  const { sales, otherIncome, expenses, payroll, net } = summary.totals
  const lines = [
    { label: t("Sales"), sign: "+", amount: sales },
    { label: t("Other income"), sign: "+", amount: otherIncome },
    { label: t("Expenses"), sign: "−", amount: expenses },
    {
      label: t("Payroll"),
      sign: "−",
      amount: payroll,
      note: t("Counted on the day it was paid"),
    },
  ]
  return (
    <section
      className={cn(PANEL, "flex flex-col p-5 @3xl:col-span-6 @5xl:col-span-4")}
    >
      <h2 className="text-base font-medium">{t("Net")}</h2>
      <p className={cn(FIGURE, "mt-2", net < 0 && "text-destructive")}>
        {money(net)}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("Income less expenses and payroll")}
      </p>
      <dl className="mt-5 divide-y divide-border border-t border-border">
        {lines.map(({ label, sign, amount, note }) => (
          <div key={label} className="flex justify-between gap-4 py-3 text-sm">
            <dt>
              {label}
              {note ? (
                <span className="block text-xs text-muted-foreground">
                  {note}
                </span>
              ) : null}
            </dt>
            <dd
              className={cn(
                "font-sans tabular-nums",
                amount === 0 && "text-muted-foreground"
              )}
            >
              {amount === 0 ? "" : `${sign} `}
              {money(amount)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto border-t border-border pt-4">
        <SummaryNotes summary={summary} />
      </div>
    </section>
  )
}

export function FinanceOverviewPage() {
  const [range, setRange] = useState(thisMonth)
  const { data: summary, isLoading, error } = useFinanceSummary(range)

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Finance")}
        description={t("Money in and out, in birr")}
      />
      <RangePicker range={range} onChange={setRange} />
      <ErrorText>{error?.message}</ErrorText>
      {isLoading ? (
        <div className="page-row gap-y-4">
          <Skeleton className="h-96 rounded-xl @3xl:col-span-6 @5xl:col-span-4" />
          <Skeleton className="h-96 rounded-xl @3xl:col-span-6 @5xl:col-span-8" />
        </div>
      ) : null}
      {summary && !error ? (
        <div className="stagger page-row gap-y-4">
          <Statement summary={summary} />
          <div
            className={cn(
              PANEL,
              "stagger page-row content-start gap-y-8 p-5 @3xl:col-span-6 @5xl:col-span-8"
            )}
          >
            <AmountList
              title={t("Sales by store")}
              rows={summary.salesByStore}
              empty={t("No sales in these dates")}
              className="@5xl:col-span-4 @5xl:pr-6"
            />
            <AmountList
              title={t("Expenses by category")}
              rows={summary.expensesByCategory}
              empty={t("No expenses in these dates")}
              className="@5xl:col-span-4 @5xl:row-span-2"
            />
            <AmountList
              title={t("Other income")}
              rows={summary.incomeByCategory}
              empty={t("No other income in these dates")}
              className="@5xl:col-span-4 @5xl:pr-6"
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
