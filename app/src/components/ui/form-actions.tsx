import { cn } from "@/lib/utils"

/**
 * A form's Cancel and Save buttons. On phones they stay in reach at the
 * bottom of the sheet while the fields scroll.
 */
export function FormActions({
  className,
  children,
  summary,
}: {
  className?: string
  children: React.ReactNode
  summary?: React.ReactNode
}) {
  return (
    <div
      data-slot="form-actions"
      className={cn(
        "flex flex-col gap-3 pt-2 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-4 max-sm:border-t max-sm:border-border max-sm:bg-popover max-sm:px-4 max-sm:pt-3 max-sm:pb-[calc(var(--safe-bottom)+0.75rem)]",
        className
      )}
    >
      {summary}
      <div className="flex justify-end gap-2 max-sm:grid max-sm:grid-flow-col max-sm:auto-cols-fr">
        {children}
      </div>
    </div>
  )
}
