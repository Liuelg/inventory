import type { ReactNode } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface StatItem {
  label: string
  value: ReactNode
}

/** One lead figure and its supporting numbers, in a single card */
export function StatGrid({
  items,
  loading = false,
}: {
  items: StatItem[]
  loading?: boolean
}) {
  return (
    <dl className="grid shrink-0 grid-cols-2 gap-px overflow-hidden rounded-xl bg-border ring-1 ring-border md:grid-cols-3">
      {items.map((item, index) => (
        <div
          key={item.label}
          className={cn(
            "bg-card px-4 py-3 md:p-5",
            index === 0 && "max-md:col-span-2 max-md:py-4"
          )}
        >
          <dt className="text-[13px] text-subtle-foreground">{item.label}</dt>
          <dd
            className={cn(
              "mt-1 font-mono text-xl leading-tight font-medium tabular-nums md:text-2xl",
              index === 0 && "max-md:text-[32px]"
            )}
          >
            {loading ? <Skeleton className="h-6 w-20" /> : item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
