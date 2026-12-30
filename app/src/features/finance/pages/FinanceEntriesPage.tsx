import { useState } from "react"
import { Download, FileSpreadsheet, Pencil, Plus, Trash2 } from "lucide-react"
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

function run(action: Promise<unknown>) {
  action.catch((err: Error) =>
    showRefused("The receipt could not be opened", err.message)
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
        aria-label={`Open the receipt of ${category}`}
        className="rounded-sm underline underline-offset-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => run(openFile(load, receipt))}
      >
        {reference || "Open"}
      </button>
      <Button
        size="icon-sm"
        variant="ghost"
        title="Download"
        aria-label={`Download the receipt of ${category}`}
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
      header: "Date",
      value: (e) => time(e.date),
      cell: (e) => formatDay(e.date),
    },
    {
      header: "Category",
      value: (e) => [e.category, e.description].filter(Boolean).join(" "),
      cell: (e) => (
        <span className="flex flex-col">
          <span className="font-medium">{e.category}</span>
          {e.description ? (
            <span className="text-xs text-muted-foreground">
              {e.description}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      header: "Paid to or from",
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
      header: "Receipt",
      value: (e) => [e.reference, e.receipt?.name].filter(Boolean).join(" "),
      cell: (e) => <Receipt entry={e} />,
    },
    {
      header: "Amount (birr)",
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
        title="Expenses and income"
        description="Everything except sales and payroll, which are counted automatically"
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
          Excel
        </Button>
        <Button onClick={() => setEditing("new")}>
          <Plus data-icon="inline-start" />
          Add entry
        </Button>
      </PageHeader>
      <RangePicker range={range} onChange={setRange}>
        <FilterSelect
          label="Type"
          className="w-full @2xl:col-span-4 @5xl:col-span-3"
          value={kind}
          onChange={setKind}
          options={[
            { value: "all", label: "Expenses and income" },
            { value: "expense", label: "Expenses" },
            { value: "income", label: "Income" },
          ]}
        />
      </RangePicker>
      <DataTable
        data={entries}
        columns={columns}
        actions={(e) => [
          { label: "Edit", icon: Pencil, onSelect: () => setEditing(e) },
          {
            label: "Delete",
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(e),
          },
        ]}
        rowName={(e) => e.category}
        keyExtractor={(e) => e._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search="Search entries"
        filterKey={[kind, range.from, range.to].join()}
        emptyMessage="Nothing recorded in these dates"
      />
      {editing ? (
        <EntryForm
          entry={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          title="Delete this entry?"
          description={`${deleting.category}, ${money(deleting.amount)} birr on ${formatDay(deleting.date)}. This can't be undone.`}
          confirmLabel="Delete"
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
