import { Fragment, type ReactNode } from "react"

import { RowSheet, type RowAction } from "@/components/row-actions"
import { Skeleton } from "@/components/ui/skeleton"
import { t } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface MobileRow {
  media?: ReactNode
  title: ReactNode
  detail?: ReactNode
  /** Right-hand side: the figure, and a quieter line below it */
  value?: ReactNode
  note?: ReactNode
  /** A switch or button of its own, beside the row */
  control?: ReactNode
  onPress?: () => void
}

/** Rows with the same key sit under one heading */
export type MobileGroup = { key: string; label: ReactNode; note?: ReactNode }

interface MobileListProps<T> {
  data: T[]
  row: (item: T) => MobileRow
  keyExtractor: (item: T) => string | number
  group?: (item: T) => MobileGroup
  actions?: (item: T) => RowAction[]
  rowName?: (item: T) => string | undefined
  /** Totals, below the rows */
  footer?: T
  loading?: boolean
  /** Shown when there are no rows */
  empty?: ReactNode
}

function RowBody({ row }: { row: MobileRow }) {
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 text-[15px] leading-5 font-medium break-words">
          {row.title}
        </span>
        {row.detail ? (
          <span className="line-clamp-2 text-[13px] leading-[18px] break-words text-muted-foreground">
            {row.detail}
          </span>
        ) : null}
      </span>
      {row.value != null || row.note ? (
        <span className="flex max-w-[45%] shrink-0 flex-col items-end gap-1 text-right">
          {row.value != null ? (
            <span className="text-sm leading-5 font-medium tabular-nums">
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

/** A table's rows on a phone: everything that matters without scrolling sideways */
export function MobileList<T>({
  data,
  row,
  keyExtractor,
  group,
  actions,
  rowName,
  footer,
  loading,
  empty,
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
      <div className="rounded-xl border border-dashed border-input px-6 py-12 text-center text-sm text-muted-foreground">
        {empty}
      </div>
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
        const rowActions = actions?.(item) ?? []
        return (
          <Fragment key={keyExtractor(item)}>
            {startsGroup ? (
              <li
                className={cn(
                  "flex items-baseline justify-between gap-3 px-4 pb-2 text-[13px] text-muted-foreground",
                  index > 0 && "pt-6"
                )}
              >
                <h2 className="font-sans font-medium text-subtle-foreground">
                  {heading.label}
                </h2>
                <span className="tabular-nums">{heading.note}</span>
              </li>
            ) : null}
            <li
              className={cn(
                "flex min-h-16 items-center gap-3 border-b border-border px-4 transition-colors has-[[data-press]:active]:bg-muted/60",
                (startsGroup || index === 0) && "border-t"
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
              {content.control}
              {rowActions.length > 0 ? (
                <div className="-mr-2 shrink-0">
                  <RowSheet actions={rowActions} name={rowName?.(item)} />
                </div>
              ) : null}
            </li>
          </Fragment>
        )
      })}
      {footer ? (
        <li className="flex min-h-16 items-center gap-3 px-4 py-3">
          <RowBody row={row(footer)} />
        </li>
      ) : null}
    </ul>
  )
}
