import { useState } from "react"
import {
  ReceiptText,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react"
import {
  ConfirmDialog,
  FilterSelect,
  NUMBER_CELL,
  PageHeader,
} from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { openFile } from "@/lib/files"
import { saveFile } from "@/lib/native"
import { showRefused } from "@/lib/notice"
import { time } from "@/lib/utils"
import { useViewState } from "@/lib/view-state"
import { exportSheets, formatDay, money } from "@/lib/erp-format"
import { financeApi } from "../api"
import { EntryForm } from "../components/EntryForm"
import { RangePicker } from "../components/RangePicker"
import { useFinanceEntries, useRefreshFinance } from "../hooks"
import { thisMonth } from "../range"
import { PAYMENT_LABELS, type FinanceEntry } from "../types"
import { t } from "@/lib/i18n"

function run(action: Promise<unknown>) {
  action.catch((err: Error) =>
    showRefused(t("The receipt could not be opened"), err.message)
  )
}

function Receipt({
  entry: { _id, category, reference, receipt },
}: {
  entry: FinanceEntry
}) {
  if (!receipt) return reference || "–"
  const load = () => financeApi.receipt(_id)
  return (
    <span className="flex items-center gap-1">
      <button
        type="button"
        aria-label={t("Open the receipt of {0}", t(category))}
        className="rounded-sm underline underline-offset-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => run(openFile(load, receipt))}
      >
        {reference || t("Open")}
      </button>
      <Button
        size="icon-sm"
        variant="ghost"
        title={t("Download")}
        aria-label={t("Download the receipt of {0}", t(category))}
        onClick={() => run(load().then((file) => saveFile(file, receipt.name)))}
      >
        <Download />
      </Button>
    </span>
  )
}

export function FinanceEntriesPage() {
  const refresh = useRefreshFinance()
  const [range, setRange] = useState(thisMonth)
  const [kind, setKind] = useViewState("kind", "all")
  const { data = [], isLoading, error, refetch } = useFinanceEntries(range)
  const [editing, setEditing] = useState<FinanceEntry | "new" | null>(null)
  const [deleting, setDeleting] = useState<FinanceEntry | null>(null)
  const entries = data.filter((e) => kind === "all" || e.kind === kind)

  const columns: ColumnDef<FinanceEntry>[] = [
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
      header: t("Paid to or from"),
      value: (e) =>
        [e.party, PAYMENT_LABELS[e.paymentMethod]].filter(Boolean).join(" "),
      cell: (e) => (
        <span className="flex flex-col">
          <span>{e.party || "–"}</span>
          <span className="text-xs text-muted-foreground">
            {PAYMENT_LABELS[e.paymentMethod]}
          </span>
        </span>
      ),
    },
    {
      header: t("Receipt"),
      value: (e) => [e.reference, e.receipt?.name].filter(Boolean).join(" "),
      cell: (e) => <Receipt entry={e} />,
    },
    {
      header: t("Amount (birr)"),
      value: (e) => (e.kind === "income" ? e.amount : -e.amount),
      cell: (e) => (
        <span className={e.kind === "income" ? "text-positive" : undefined}>
          {e.kind === "income" ? "+" : "−"}
          {money(e.amount)}
        </span>
      ),
      className: NUMBER_CELL,
    },
  ]

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Expenses and income")}
        description={t(
          "Everything except sales and payroll, which are counted automatically"
        )}
      >
        <Button
          variant="outline"
          disabled={entries.length === 0}
          onClick={() =>
            exportSheets(`expenses_${range.from}_${range.to}.xlsx`, {
              Entries: entries.map((e) => ({
                Date: e.date,
                Type: e.kind,
                Category: e.category,
                Description: e.description ?? "",
                "Paid to or from": e.party ?? "",
                "Paid by": PAYMENT_LABELS[e.paymentMethod],
                Reference: e.reference ?? "",
                Receipt: e.receipt?.name ?? "",
                Amount: e.amount,
              })),
            })
          }
        >
          <FileSpreadsheet data-icon="inline-start" strokeWidth={1.5} />
          {t("Excel")}
        </Button>
        <Button onClick={() => setEditing("new")}>
          <Plus data-icon="inline-start" />
          {t("Add entry")}
        </Button>
      </PageHeader>
      <RangePicker range={range} onChange={setRange}>
        <FilterSelect
          label={t("Type")}
          className="w-full @2xl:col-span-4 @5xl:col-span-3"
          value={kind}
          onChange={setKind}
          options={[
            { value: "all", label: t("Expenses and income") },
            { value: "expense", label: t("Expenses") },
            { value: "income", label: t("Income") },
          ]}
        />
      </RangePicker>
      <DataTable
        data={entries}
        columns={columns}
        actions={(e) => [
          { label: t("Edit"), icon: Pencil, onSelect: () => setEditing(e) },
          {
            label: t("Delete"),
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(e),
          },
        ]}
        menuActions={({ _id, receipt }) =>
          receipt
            ? [
                {
                  label: t("Open receipt"),
                  icon: ReceiptText,
                  onSelect: () =>
                    run(openFile(() => financeApi.receipt(_id), receipt)),
                },
              ]
            : []
        }
        mobileRow={(e) => ({
          title: t(e.category),
          detail: [e.party, e.description].filter(Boolean).join(" · "),
          value: (
            <span className={e.kind === "income" ? "text-positive" : undefined}>
              {e.kind === "income" ? "+" : "−"}
              {money(e.amount)}
            </span>
          ),
          note: formatDay(e.date),
          onPress: () => setEditing(e),
        })}
        rowName={(e) => t(e.category)}
        keyExtractor={(e) => e._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search entries")}
        filterKey={[kind, range.from, range.to].join()}
        emptyMessage={t("Nothing recorded in these dates")}
      />
      {editing ? (
        <EntryForm
          entry={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          title={t("Delete this entry?")}
          description={t(
            "{0}, {1} birr on {2}. This can't be undone.",
            t(deleting.category),
            money(deleting.amount),
            formatDay(deleting.date)
          )}
          confirmLabel={t("Delete")}
          destructive
          onConfirm={async () => {
            await financeApi.deleteEntry(deleting._id)
            await refresh()
          }}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
