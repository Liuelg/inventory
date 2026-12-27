import { Fragment, type ReactNode } from "react"
import { MoreVertical, type LucideIcon } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"

export interface RowAction {
  label: string
  icon: LucideIcon
  onSelect: () => void
  destructive?: boolean
  disabled?: boolean
}

export interface MobileRow {
  /** Used in the label of the row's menu button */
  name: string
  media?: ReactNode
  title: ReactNode
  detail?: ReactNode
  /** Right-hand side: the figure, and a quieter line below it */
  value?: ReactNode
  note?: ReactNode
  onPress?: () => void
  actions?: RowAction[]
}

export interface MobileListProps<T> {
  data: T[]
  row: (item: T) => MobileRow
  keyExtractor: (item: T) => string | number
  /** Rows with the same key sit under one heading */
  group?: (item: T) => { key: string; label: ReactNode; note?: ReactNode }
  loading?: boolean
  emptyMessage?: ReactNode
}

function RowBody({ row }: { row: MobileRow }) {
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 text-[15px] leading-5 font-medium">
          {row.title}
        </span>
        {row.detail ? (
          <span className="line-clamp-1 text-[13px] leading-[18px] break-all text-muted-foreground">
            {row.detail}
          </span>
        ) : null}
      </span>
      {row.value != null || row.note ? (
        <span className="flex max-w-[45%] shrink-0 flex-col items-end gap-1 text-right">
          {row.value != null ? (
            <span className="font-mono text-sm leading-5 font-medium tabular-nums">
              {row.value}
            </span>
          ) : null}
          {row.note ? (
            <span className="text-[13px] leading-4 text-muted-foreground tabular-nums">
              {row.note}
            </span>
          ) : null}
        </span>
      ) : null}
    </>
  )
}

function RowMenu({ row }: { row: MobileRow }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("Actions for {0}", row.name)}
        className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-muted"
      >
        <MoreVertical className="size-[18px]" strokeWidth={1.5} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {row.actions?.map((action) => (
          <DropdownMenuItem
            key={action.label}
            variant={action.destructive ? "destructive" : "default"}
            disabled={action.disabled}
            onSelect={action.onSelect}
          >
            <action.icon strokeWidth={1.5} />
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** A table's rows on a phone: everything that matters without scrolling sideways */
export function MobileList<T>({
  data,
  row,
  keyExtractor,
  group,
  loading,
  emptyMessage,
}: MobileListProps<T>) {
  if (loading) {
    return (
      <div role="status" aria-label={t("Loading")} className="flex flex-col">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex h-[72px] items-center gap-3">
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
            </div>
            <Skeleton className="h-4 w-14" />
          </div>
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-input px-6 py-12 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </p>
    )
  }

  return (
    <ul className="-mx-4 flex flex-col">
      {data.map((item, index) => {
        const content = row(item)
        const heading = group?.(item)
        const startsGroup =
          heading &&
          heading.key !== (index > 0 ? group?.(data[index - 1]).key : null)
        return (
          <Fragment key={keyExtractor(item)}>
            {startsGroup ? (
              <li
                className={cn(
                  "flex items-baseline justify-between gap-3 px-4 pb-2 text-[13px] text-muted-foreground",
                  index > 0 && "pt-6"
                )}
              >
                <h2 className="font-medium text-subtle-foreground">
                  {heading.label}
                </h2>
                <span className="font-mono tabular-nums">{heading.note}</span>
              </li>
            ) : null}
            <li
              className={cn(
                "flex min-h-16 items-center gap-3 px-4 transition-colors has-[[data-press]:active]:bg-muted/60",
                startsGroup && "border-t border-border",
                "border-b border-border"
              )}
            >
              {content.media}
              {content.onPress ? (
                <button
                  type="button"
                  data-press
                  onClick={content.onPress}
                  className="flex min-w-0 flex-1 items-center gap-3 self-stretch rounded-md py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RowBody row={content} />
                </button>
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-3 py-3">
                  <RowBody row={content} />
                </div>
              )}
              {content.actions?.length ? <RowMenu row={content} /> : null}
            </li>
          </Fragment>
        )
      })}
    </ul>
  )
}
