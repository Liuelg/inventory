import { StatusLabel, type StatusTone } from "@/components/StatusLabel"
import type { RunStatus } from "../types"

const STATUS: Record<RunStatus, { tone: StatusTone; label: string }> = {
  draft: { tone: "neutral", label: "Draft" },
  approved: { tone: "pending", label: "Approved, not paid" },
  paid: { tone: "positive", label: "Paid" },
}

export function RunStatusLabel({ status }: { status: RunStatus }) {
  return (
    <StatusLabel tone={STATUS[status].tone}>{STATUS[status].label}</StatusLabel>
  )
}
