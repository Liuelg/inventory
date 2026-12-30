import { useState } from "react"
import { PageHeader } from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { Button } from "@/components/ui/button"
import { useAuthSession } from "@/hooks/use-auth-session"
import { cn, time } from "@/lib/utils"
import { useViewState } from "@/lib/view-state"
import { EInvoiceBadge } from "../components/EInvoiceBadge"
import { ReceiptDialog } from "../components/ReceiptDialog"
import { TaxSettingsForm } from "../components/TaxSettingsForm"
import { useEInvoices, useEInvoicingStatus } from "../hooks"
import { EINVOICE_LABELS, type EInvoice } from "../types"

const OPEN_STATUSES = ["pending", "submitting", "rejected"]
const HOUR = 60 * 60 * 1000

function isOpen(invoice: EInvoice) {
  return OPEN_STATUSES.includes(invoice.status)
}

function hoursLeft(invoice: EInvoice) {
  return Math.ceil((new Date(invoice.dueAt).getTime() - Date.now()) / HOUR)
}

function Deadline({ invoice }: { invoice: EInvoice }) {
  if (!isOpen(invoice)) return "-"
  const left = hoursLeft(invoice)
  return (
    <span className={cn(left < 24 && "text-destructive")}>
      {left <= 0 ? "Overdue" : `${left} h left`}
    </span>
  )
}

const getColumns = (open: (saleId: string) => void): ColumnDef<EInvoice>[] => [
  {
    header: "Invoice",
    value: (i) => i.invoiceNumber,
    cell: (i) => (
      <button
        type="button"
        className="rounded-sm font-medium outline-none hover:underline hover:underline-offset-3 focus-visible:ring-2 focus-visible:ring-ring"
        onClick={(e) => {
          e.stopPropagation()
          open(i.sale)
        }}
      >
        {i.invoiceNumber}
      </button>
    ),
  },
  {
    header: "Status",
    value: (i) => EINVOICE_LABELS[i.status],
    cell: (i) => <EInvoiceBadge status={i.status} />,
  },
  {
    header: "Total (ETB)",
    value: (i) => i.document?.totals.gross,
    cell: (i) => i.document?.totals.gross.toFixed(2) ?? "-",
    className: "text-right",
  },
  {
    header: "VAT",
    value: (i) => i.document?.totals.vat,
    cell: (i) => i.document?.totals.vat.toFixed(2) ?? "-",
    className: "hidden text-right sm:table-cell",
  },
  {
    header: "Deadline",
    value: (i) => (isOpen(i) ? time(i.dueAt) : undefined),
    cell: (i) => <Deadline invoice={i} />,
  },
  {
    header: "Store",
    value: (i) => i.store?.name,
    cell: (i) => i.store?.name ?? "-",
    className: "hidden md:table-cell",
  },
  {
    header: "Date",
    value: (i) => time(i.issuedAt),
    cell: (i) => new Date(i.issuedAt).toLocaleString(),
    className: "hidden md:table-cell",
  },
]

export function EInvoicesPage() {
  const { data: session } = useAuthSession()
  const { data: status } = useEInvoicingStatus()
  const {
    data: invoices,
    isLoading,
    error,
    refetch,
  } = useEInvoices(!!status?.enabled)
  const [shown, setShown] = useViewState("shown", "all")
  const onlyOpen = shown === "open"
  const [saleId, setSaleId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const openCount = invoices?.filter(isOpen).length ?? 0
  const rows = (invoices ?? []).filter((i) => !onlyOpen || isOpen(i))

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title="Tax invoices"
        description={
          openCount
            ? `${openCount} not registered yet`
            : "Everything is registered"
        }
      >
        <Button
          variant="outline"
          aria-pressed={onlyOpen}
          onClick={() => setShown(onlyOpen ? "all" : "open")}
        >
          {onlyOpen ? "Show all" : "Show unregistered"}
        </Button>
        {session?.role === "admin" ? (
          <Button onClick={() => setSettingsOpen(true)}>Tax settings</Button>
        ) : null}
      </PageHeader>
      {status?.isTest ? (
        <p className="rounded-lg border bg-card px-3 py-2 text-sm text-subtle-foreground">
          Test mode. Nothing is sent to the Ministry of Revenues, and these
          receipts are not valid.
        </p>
      ) : null}
      <DataTable
        data={rows}
        columns={getColumns(setSaleId)}
        keyExtractor={(i) => i._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search="Search invoice, store or status"
        filterKey={shown}
        emptyMessage={
          onlyOpen ? "Everything is registered" : "No tax invoices yet"
        }
        onRowClick={(i) => setSaleId(i.sale)}
      />
      <ReceiptDialog
        key={saleId}
        saleId={saleId}
        onClose={() => setSaleId(null)}
      />
      <TaxSettingsForm
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  )
}
