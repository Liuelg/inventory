import { cn } from "@/lib/utils"
import type { EInvoiceStatus } from "../types"
import { t } from "@/lib/i18n"

const LABELS: Record<EInvoiceStatus, { label: string; className: string }> = {
  pending: { label: t("Waiting"), className: "text-brand" },
  submitting: { label: t("Sending"), className: "text-brand" },
  registered: { label: t("Registered"), className: "text-positive" },
  rejected: { label: t("Needs fixing"), className: "text-destructive" },
  cancel_requested: { label: t("Cancelling"), className: "text-brand" },
  cancelled: { label: t("Cancelled"), className: "text-muted-foreground" },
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
