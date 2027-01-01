import { cn } from "@/lib/utils"
import { EINVOICE_LABELS, type EInvoiceStatus } from "../types"

const COLORS: Record<EInvoiceStatus, string> = {
  pending: "text-brand",
  submitting: "text-brand",
  registered: "text-positive",
  rejected: "text-destructive",
  cancel_requested: "text-brand",
  cancelled: "text-muted-foreground",
}

export function EInvoiceBadge({ status }: { status: EInvoiceStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-sm bg-muted px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
        COLORS[status]
      )}
    >
      {EINVOICE_LABELS[status]}
    </span>
  )
}
