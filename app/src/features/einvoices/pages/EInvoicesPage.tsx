import { formatMoment } from "@/lib/erp-format"
import { formatAmount } from "@/lib/format"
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
import { t } from "@/lib/i18n"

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
      {left <= 0 ? t("Overdue") : t("{0} h left", left)}
    </span>
  )
}

const getColumns = (open: (saleId: string) => void): ColumnDef<EInvoice>[] => [
  {
    header: t("Invoice"),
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
    header: t("Status"),
    value: (i) => EINVOICE_LABELS[i.status],
    cell: (i) => <EInvoiceBadge status={i.status} />,
  },
  {
    header: t("Total (ETB)"),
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
    header: t("Deadline"),
    value: (i) => (isOpen(i) ? time(i.dueAt) : undefined),
    cell: (i) => <Deadline invoice={i} />,
  },
  {
    header: t("Store"),
    value: (i) => i.store?.name,
    cell: (i) => i.store?.name ?? "-",
    className: "hidden md:table-cell",
  },
  {
    header: t("Date"),
    value: (i) => time(i.issuedAt),
    cell: (i) => formatMoment(i.issuedAt, true),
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
        title={t("Tax invoices")}
        description={
          openCount
            ? t("{0} not registered yet", openCount)
            : t("Everything is registered")
        }
      >
        <Button
          variant="outline"
          aria-pressed={onlyOpen}
          onClick={() => setShown(onlyOpen ? "all" : "open")}
        >
          {onlyOpen ? t("Show all") : t("Show unregistered")}
        </Button>
        {session?.role === "admin" ? (
          <Button onClick={() => setSettingsOpen(true)}>
            {t("Tax settings")}
          </Button>
        ) : null}
      </PageHeader>
      {status?.isTest ? (
        <p className="rounded-lg border bg-card px-3 py-2 text-sm text-subtle-foreground">
          {t(
            "Test mode. Nothing is sent to the Ministry of Revenues, and these receipts are not valid."
          )}
        </p>
      ) : null}
      <DataTable
        data={rows}
        columns={getColumns(setSaleId)}
        keyExtractor={(i) => i._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search invoice, store or status")}
        filterKey={shown}
        emptyMessage={
          onlyOpen ? t("Everything is registered") : t("No tax invoices yet")
        }
        mobileRow={(i) => ({
          title: i.invoiceNumber,
          detail: [formatMoment(i.issuedAt), i.store?.name]
            .filter(Boolean)
            .join(" · "),
          value: i.document
            ? t("{0} ETB", formatAmount(i.document.totals.gross))
            : undefined,
          note: isOpen(i) ? (
            <Deadline invoice={i} />
          ) : (
            <EInvoiceBadge status={i.status} />
          ),
        })}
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
