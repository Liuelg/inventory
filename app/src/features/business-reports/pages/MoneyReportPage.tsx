import { useState } from "react"
import { FileSpreadsheet } from "lucide-react"
import { NUMBER_CELL, PageHeader, Stats } from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { RangePicker } from "@/features/finance/components/RangePicker"
import { SummaryNotes } from "@/features/finance/components/SummaryNotes"
import { useFinanceEntries, useFinanceSummary } from "@/features/finance/hooks"
import { thisYear } from "@/features/finance/range"
import {
  PAYMENT_LABELS,
  type EntryKind,
  type FinanceEntry,
  type FinanceSummary,
} from "@/features/finance/types"
import { exportSheets, formatDay, formatPeriod, money } from "@/lib/erp-format"
import { time } from "@/lib/utils"
import { t } from "@/lib/i18n"

type Source = { name: string; amount: number }

/**
 * Both reports add what the system counts by itself (sales, paid payrolls) to
 * what was entered by hand, so their totals agree with the financial report.
 */
const REPORTS = {
  income: {
    title: t("Income report"),
    description: t("Sales and other income, in birr"),
    total: t("Total income"),
    counted: t("Sales"),
    entered: t("Other income"),
    source: t("Source"),
    entries: t("Other income entries"),
    party: t("Received from"),
    file: "income",
    countedOf: (t: FinanceSummary["totals"]) => t.sales,
    enteredOf: (t: FinanceSummary["totals"]) => t.otherIncome,
    sources: (s: FinanceSummary): Source[] => [
      ...s.salesByStore.map((store) => ({
        ...store,
        name: t("Sales, {0}", store.name),
      })),
      ...s.incomeByCategory,
    ],
  },
  expense: {
    title: t("Expense report"),
    description: t("Expenses and paid payrolls, in birr"),
    total: t("Total spent"),
    counted: t("Payroll"),
    entered: t("Other expenses"),
    source: t("Category"),
    entries: t("Expense entries"),
    party: t("Paid to"),
    file: "expenses",
    countedOf: (t: FinanceSummary["totals"]) => t.payroll,
    enteredOf: (t: FinanceSummary["totals"]) => t.expenses,
    sources: (s: FinanceSummary): Source[] => [
      ...(s.totals.payroll
        ? [{ name: t("Payroll"), amount: s.totals.payroll }]
        : []),
      ...s.expensesByCategory,
    ],
  },
}

export function MoneyReportPage({ kind }: { kind: EntryKind }) {
  const report = REPORTS[kind]
  const [range, setRange] = useState(thisYear)
  const summary = useFinanceSummary(range)
  const all = useFinanceEntries(range)

  const totals = summary.data?.totals
  const counted = totals ? report.countedOf(totals) : 0
  const entered = totals ? report.enteredOf(totals) : 0
  const total = Math.round((counted + entered) * 100) / 100
  const sources = summary.data
    ? report.sources(summary.data).sort((a, b) => b.amount - a.amount)
    : []
  const entries = (all.data ?? []).filter((e) => e.kind === kind)
  const share = (amount: number) => (total ? (amount / total) * 100 : 0)

  const sourceColumns: ColumnDef<Source>[] = [
    {
      header: report.source,
      value: (s) => s.name,
      cell: (s) => <span className="font-medium">{t(s.name)}</span>,
    },
    {
      header: t("Share"),
      value: (s) => s.amount,
      cell: (s) => `${share(s.amount).toFixed(1)}%`,
      className: NUMBER_CELL,
    },
    {
      header: t("Amount"),
      value: (s) => s.amount,
      cell: (s) => money(s.amount),
      className: NUMBER_CELL,
    },
  ]

  const entryColumns: ColumnDef<FinanceEntry>[] = [
    {
      header: t("Date"),
      value: (e) => time(e.date),
      cell: (e) => formatDay(e.date),
    },
    {
      header: t("Category"),
      value: (e) => [e.category, e.description].filter(Boolean).join(" "),
      cell: (e) => (
        <span className="flex flex-col">
          <span className="font-medium">{t(e.category)}</span>
          {e.description ? (
            <span className="text-xs text-muted-foreground">
              {e.description}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      header: report.party,
      value: (e) => e.party,
      cell: (e) => e.party || "–",
    },
    {
      header: t("Payment"),
      value: (e) => PAYMENT_LABELS[e.paymentMethod],
      cell: (e) => PAYMENT_LABELS[e.paymentMethod],
    },
    {
      header: t("Amount"),
      value: (e) => e.amount,
      cell: (e) => money(e.amount),
      className: NUMBER_CELL,
    },
  ]

  function download({ months, totals }: FinanceSummary) {
    exportSheets(`${report.file}_${range.from}_${range.to}.xlsx`, {
      [`By ${report.source.toLowerCase()}`]: [
        ...sources,
        { name: "Total", amount: total },
      ].map((s) => ({
        [report.source]: s.name,
        "Amount (birr)": s.amount,
        "Share (%)": Math.round(share(s.amount) * 10) / 10,
      })),
      "By month": [
        ...months.map((m) => ({ ...m, label: formatPeriod(m.period) })),
        { ...totals, label: t("Total") },
      ].map((m) => ({
        Month: m.label,
        [report.counted]: report.countedOf(m),
        [report.entered]: report.enteredOf(m),
        [report.total]:
          Math.round((report.countedOf(m) + report.enteredOf(m)) * 100) / 100,
      })),
      ...(entries.length > 0 && {
        [report.entries]: entries.map((e) => ({
          Date: e.date,
          Category: e.category,
          Description: e.description ?? "",
          [report.party]: e.party ?? "",
          Payment: PAYMENT_LABELS[e.paymentMethod],
          Reference: e.reference ?? "",
          ...(kind === "expense" && { Receipt: e.receipt?.name ?? "" }),
          "Amount (birr)": e.amount,
          "Added by": e.createdBy ?? "",
        })),
      }),
    })
  }

  return (
    <div className="page-grid gap-y-5">
      <PageHeader title={report.title} description={report.description}>
        <Button
          variant="outline"
          // Never a file with only half of the report
          disabled={!summary.data || !all.data || sources.length === 0}
          onClick={() => summary.data && download(summary.data)}
        >
          <FileSpreadsheet data-icon="inline-start" strokeWidth={1.5} />
          {t("Excel")}
        </Button>
      </PageHeader>
      <RangePicker range={range} onChange={setRange} />
      {summary.error ? null : (
        <Stats
          loading={!summary.data}
          items={[
            { label: report.total, value: money(total) },
            { label: report.counted, value: money(counted) },
            { label: report.entered, value: money(entered) },
          ]}
        />
      )}
      <DataTable
        data={sources}
        name="sources"
        columns={sourceColumns}
        mobileRow={(s) => ({
          title: t(s.name),
          value: money(s.amount),
          note: `${share(s.amount).toFixed(1)}%`,
        })}
        keyExtractor={(s) => s.name}
        loading={summary.isLoading}
        error={summary.error}
        onRetry={summary.refetch}
        footer={{ name: t("Total"), amount: total }}
        pageSize={false}
        emptyMessage={t("Nothing in these dates")}
      />
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-medium">{report.entries}</h2>
        <DataTable
          data={entries}
          name="entries"
          columns={entryColumns}
          mobileRow={(e) => ({
            title: t(e.category),
            detail: [e.party, e.description].filter(Boolean).join(" · "),
            value: money(e.amount),
            note: formatDay(e.date),
          })}
          keyExtractor={(e) => e._id}
          loading={all.isLoading}
          error={all.error}
          onRetry={all.refetch}
          search={t("Search entries")}
          filterKey={[range.from, range.to].join()}
          emptyMessage={t("Nothing entered in these dates")}
        />
      </section>
      {summary.data ? (
        <SummaryNotes summary={summary.data} about={kind} />
      ) : null}
    </div>
  )
}
