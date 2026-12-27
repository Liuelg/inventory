import * as React from "react"
import { MobileList, type MobileListProps } from "@/components/MobileList"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { t } from "@/lib/i18n"

/* ------------------------------------------------------------------ */
/*  Reusable DataTable                                                 */
/* ------------------------------------------------------------------ */

export interface ColumnDef<T> {
  header: React.ReactNode
  cell: (row: T, index: number) => React.ReactNode
  className?: string
}

export interface DataTableProps<T> {
  data: T[]
  columns: ColumnDef<T>[]
  keyExtractor: (row: T) => string | number
  emptyMessage?: React.ReactNode
  loading?: boolean
  containerClassName?: string
  tableClassName?: string
  /** Scroll the rows inside the table and keep the header in view */
  fixedHeader?: boolean
  onRowClick?: (row: T) => void
  /** How a row looks on a phone, where the table's columns don't fit */
  mobileRow?: MobileListProps<T>["row"]
  mobileGroup?: MobileListProps<T>["group"]
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  emptyMessage = t("Nothing here yet"),
  loading = false,
  containerClassName,
  tableClassName,
  fixedHeader = false,
  onRowClick,
  mobileRow,
  mobileGroup,
}: DataTableProps<T>) {
  const isMobile = useIsMobile()

  if (isMobile && mobileRow) {
    return (
      <MobileList
        data={data}
        row={mobileRow}
        group={mobileGroup}
        keyExtractor={keyExtractor}
        loading={loading}
        emptyMessage={emptyMessage}
      />
    )
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div
          role="status"
          aria-label={t("Loading")}
          className="size-5 animate-spin rounded-full border-2 border-muted-foreground/40 border-t-transparent"
        />
      </div>
    )
  }

  return (
    <div
      className={cn(
        "relative w-full min-w-0 overflow-x-auto rounded-xl border border-border bg-card",
        fixedHeader && "table-scroll",
        containerClassName
      )}
    >
      <table
        className={cn(
          "w-full caption-bottom border-separate border-spacing-0 text-sm",
          tableClassName
        )}
      >
        <TableHeader className="bg-card">
          <TableRow>
            {columns.map((col, i) => (
              <TableHead
                key={i}
                className={cn(
                  "sticky top-0 z-10 bg-card shadow-[0_1px_0_0_var(--border)]",
                  col.className
                )}
              >
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-24 text-center text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            data.map((row, rowIndex) => (
              <TableRow
                key={keyExtractor(row)}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  "hover:bg-muted/40",
                  onRowClick && "cursor-pointer"
                )}
              >
                {columns.map((col, colIndex) => (
                  <TableCell
                    key={colIndex}
                    className={cn(
                      rowIndex > 0 && "border-t border-border",
                      col.className
                    )}
                  >
                    {col.cell(row, rowIndex)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </table>
    </div>
  )
}
