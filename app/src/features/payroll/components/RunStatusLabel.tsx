import { StatusLabel, type StatusTone } from "@/components/StatusLabel"
import type { RunStatus } from "../types"
import { t } from "@/lib/i18n"

const STATUS: Record<RunStatus, { tone: StatusTone; label: string }> = {
  draft: { tone: "neutral", label: t("Draft") },
  approved: { tone: "pending", label: t("Approved, not paid") },
  paid: { tone: "positive", label: t("Paid") },
}

export function RunStatusLabel({ status }: { status: RunStatus }) {
  return (
    <StatusLabel tone={STATUS[status].tone}>{STATUS[status].label}</StatusLabel>
  )
}
