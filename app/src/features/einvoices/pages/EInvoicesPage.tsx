import { useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { Button } from "@/components/ui/button"
import { useAuthSession } from "@/hooks/use-auth-session"
import { formatDateTime } from "@/lib/date"
import { formatAmount, formatDay } from "@/lib/format"
import { cn } from "@/lib/utils"
import { EInvoiceBadge } from "../components/EInvoiceBadge"
import { ReceiptDialog } from "../components/ReceiptDialog"
import { TaxSettingsForm } from "../components/TaxSettingsForm"
import { useEInvoices, useEInvoicingStatus } from "../hooks"
import type { EInvoice } from "../types"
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

const columns: ColumnDef<EInvoice>[] = [
  {
    header: t("Invoice"),
    cell: (i) => <span className="font-medium">{i.invoiceNumber}</span>,
  },
  { header: t("Status"), cell: (i) => <EInvoiceBadge status={i.status} /> },
  {
    header: t("Total (ETB)"),
    cell: (i) => i.document?.totals.gross.toFixed(2) ?? "-",
    className: "text-right",
  },
  {
    header: t("VAT"),
    cell: (i) => i.document?.totals.vat.toFixed(2) ?? "-",
    className: "hidden text-right sm:table-cell",
  },
  { header: t("Deadline"), cell: (i) => <Deadline invoice={i} /> },
  {
    header: t("Store"),
    cell: (i) => i.store?.name ?? "-",
    className: "hidden md:table-cell",
  },
  {
    header: t("Date"),
    cell: (i) => formatDateTime(i.issuedAt),
    className: "hidden md:table-cell",
  },
]

export function EInvoicesPage() {
  const { data: session } = useAuthSession()
  const { data: status } = useEInvoicingStatus()
  const { data: invoices, isLoading, error } = useEInvoices(!!status?.enabled)
  const [onlyOpen, setOnlyOpen] = useState(false)
  const [saleId, setSaleId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const openCount = invoices?.filter(isOpen).length ?? 0
  const rows = (invoices ?? []).filter((i) => !onlyOpen || isOpen(i))

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-medium max-md:sr-only">
            {t("Tax invoices")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {openCount
              ? t("{0} not registered yet", openCount)
              : t("Everything is registered")}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            aria-pressed={onlyOpen}
            onClick={() => setOnlyOpen((v) => !v)}
          >
            {onlyOpen ? t("Show all") : t("Show unregistered")}
          </Button>
          {session?.role === "admin" ? (
            <Button onClick={() => setSettingsOpen(true)}>
              {t("Tax settings")}
            </Button>
          ) : null}
        </div>
      </div>
      {status?.isTest ? (
        <p className="rounded-lg border bg-card px-3 py-2 text-sm text-subtle-foreground">
          {t(
            "Test mode. Nothing is sent to the Ministry of Revenues, and these receipts are not valid."
          )}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error.message}
        </p>
      ) : null}
      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(i) => i._id}
        loading={isLoading}
        emptyMessage={t("No tax invoices yet")}
        mobileRow={(i) => ({
          name: i.invoiceNumber,
          title: i.invoiceNumber,
          detail: [formatDay(i.issuedAt), i.store?.name]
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
          onPress: () => setSaleId(i.sale),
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
