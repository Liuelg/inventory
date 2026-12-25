import { cn } from "@/lib/utils"
import type { EInvoiceStatus } from "../types"

const LABELS: Record<EInvoiceStatus, { label: string; className: string }> = {
  pending: { label: "Waiting", className: "text-brand" },
  submitting: { label: "Sending", className: "text-brand" },
  registered: { label: "Registered", className: "text-positive" },
  rejected: { label: "Needs fixing", className: "text-destructive" },
  cancel_requested: { label: "Cancelling", className: "text-brand" },
  cancelled: { label: "Cancelled", className: "text-muted-foreground" },
}

export function EInvoiceBadge({ status }: { status: EInvoiceStatus }) {
  const { label, className } = LABELS[status]
  return (
    <span
      className={cn(
        "inline-flex rounded-sm bg-muted px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
        className
      )}
    >
      {label}
    </span>
  )
}
