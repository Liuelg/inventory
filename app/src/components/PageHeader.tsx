import type { ReactNode } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: string
  count?: number
  description?: ReactNode
  /** Keep the description on phones, where it is hidden to save space */
  keepDescription?: boolean
  /** The page's main action. On phones it floats above the bottom bar. */
  action?: { label: string; onClick: () => void }
  children?: ReactNode
}

/** On phones the app bar already shows the title, so only the action is visible */
export function PageHeader({
  title,
  count,
  description,
  keepDescription = false,
  action,
  children,
}: PageHeaderProps) {
  return (
    <div className="flex w-full shrink-0 items-start justify-between gap-4 max-md:contents">
      <div className="max-md:contents">
        <h1 className="text-[28px] leading-tight font-medium max-md:sr-only">
          {title}
          {count != null ? (
            <span className="ml-2 align-middle font-mono text-sm font-normal text-muted-foreground tabular-nums">
              {count}
            </span>
          ) : null}
        </h1>
        {description ? (
          <p
            className={cn(
              "text-sm text-muted-foreground md:mt-1",
              !keepDescription && "max-md:sr-only"
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {children || action ? (
        <div className="flex items-center gap-2 max-md:contents">
          {children}
          {action ? (
            <Button
              data-fab
              onClick={action.onClick}
              className="max-md:fixed max-md:right-4 max-md:bottom-[calc(var(--safe-bottom)+4.5rem)] max-md:z-30 max-md:h-13 max-md:rounded-2xl max-md:bg-brand max-md:px-5 max-md:text-[15px] max-md:text-brand-foreground max-md:shadow-[0_4px_16px_rgba(0,0,0,0.28)]"
            >
              <Plus data-icon="inline-start" />
              {action.label}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
