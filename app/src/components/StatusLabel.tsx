import { cn } from "@/lib/utils"

export type StatusTone = "positive" | "pending" | "negative" | "neutral"

const DOT: Record<StatusTone, string> = {
  positive: "bg-positive",
  pending: "bg-brand",
  negative: "bg-destructive",
  neutral: "bg-muted-foreground",
}

/** Quiet status: a small dot in the meaning's color plus plain text */
export function StatusLabel({
  tone,
  children,
  className,
}: {
  tone: StatusTone
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-sm text-subtle-foreground",
        className
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT[tone])} />
      {children}
    </span>
  )
}
