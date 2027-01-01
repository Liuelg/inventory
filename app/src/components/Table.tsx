import { useRef, useState, type MouseEvent, type ReactNode } from "react"
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Search,
} from "lucide-react"
import {
  MobileList,
  type MobileGroup,
  type MobileRow,
} from "@/components/MobileList"
import { RowButtons, RowSheet, type RowAction } from "@/components/row-actions"
import { Button } from "@/components/ui/button"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { useViewState } from "@/lib/view-state"
import { t } from "@/lib/i18n"

type Value = string | number | null | undefined

export interface ColumnDef<T> {
  header: ReactNode
  cell: (row: T, index: number) => ReactNode
  className?: string
  /**
   * What the column sorts by; without it, it can't be sorted. Text is also what
   * the search looks through, so give dates as numbers (see `time`). Leave out
   * a missing value: those rows always come last.
   */
  value?: (row: T) => Value
}

export interface DataTableProps<T> {
  data: T[]
  columns: ColumnDef<T>[]
  keyExtractor: (row: T) => string | number
  emptyMessage?: ReactNode
  loading?: boolean
  /** Why the rows couldn't be loaded */
  error?: Error | null
  onRetry?: () => unknown
  /** Shows a search field with this text, over the columns that hold text */
  search?: string
  /** Filters and other controls, on the line of the search field */
  toolbar?: ReactNode
  /** Rows on a page, or false to always show all of them */
  pageSize?: number | false
  /** Changes when a filter outside the table does: back to the first page */
  filterKey?: string
  /** Needed when a page has more than one table */
  name?: string
  /** Totals. They stay below the rows, however those are sorted. */
  footer?: T
  containerClassName?: string
  tableClassName?: string
  /** Scroll the rows inside the table and keep the header in view */
  fixedHeader?: boolean
  onRowClick?: (row: T) => void
  /**
   * What can be done with a row: buttons at its end and the menu of a right
   * click, or on a phone one button that brings them up from the bottom.
   */
  actions?: (row: T) => RowAction[]
  /** More for the menu of a right click, above the `actions` */
  menuActions?: (row: T) => RowAction[]
  /** Which row this is, for its actions */
  rowName?: (row: T) => string | undefined
  /** How a row looks on a phone, where the columns don't fit */
  mobileRow?: (row: T) => MobileRow
  mobileGroup?: (row: T) => MobileGroup
  /** On a phone, keep the first column in view while the rest scrolls */
  pinFirst?: boolean
}

const PAGE_SIZES = [10, 25, 50, 100]
const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
})

const isMissing = (value: Value) =>
  value === null || value === undefined || value === "" || Number.isNaN(value)

/** How a sorted column is remembered */
const columnId = <T,>({ header, value }: ColumnDef<T>) =>
  value && typeof header === "string" ? header.toLowerCase() : undefined

function sortRows<T>(rows: T[], value: (row: T) => Value, descending: boolean) {
  return rows
    .map((row) => ({ row, value: value(row) }))
    .sort((a, b) => {
      const missing = Number(isMissing(a.value)) - Number(isMissing(b.value))
      if (missing || isMissing(a.value)) return missing
      const order =
        typeof a.value === "number" && typeof b.value === "number"
          ? a.value - b.value
          : collator.compare(String(a.value), String(b.value))
      return descending ? -order : order
    })
    .map(({ row }) => row)
}

function searchRows<T>(rows: T[], columns: ColumnDef<T>[], search: string) {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return rows
  return rows.filter((row) => {
    const text = columns
      .map((column) => column.value?.(row))
      .filter((value) => typeof value === "string")
      .join("\n")
      .toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

function SortButton({
  children,
  direction,
  alignRight,
  onClick,
}: {
  children: ReactNode
  direction?: "ascending" | "descending"
  alignRight: boolean
  onClick: () => void
}) {
  const Icon =
    direction === "ascending"
      ? ArrowUp
      : direction === "descending"
        ? ArrowDown
        : ChevronsUpDown
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative inline-flex h-10 items-center rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        direction && "text-foreground"
      )}
    >
      {children}
      <Icon
        aria-hidden
        strokeWidth={1.5}
        className={cn(
          // In the space between the columns, so the table gets no wider. With
          // figures it goes before the text, which stays in line with them.
          "absolute size-3",
          alignRight ? "right-full mr-0.5" : "left-full",
          !direction && "opacity-40 group-hover:opacity-100"
        )}
      />
    </button>
  )
}

/** The one table of this app: sorting, search, pages, and what to say without rows. */
export function DataTable<T>({
  data,
  columns: dataColumns,
  keyExtractor,
  emptyMessage = t("Nothing here yet"),
  loading = false,
  error,
  onRetry,
  search: searchLabel,
  toolbar,
  pageSize = 25,
  filterKey = "",
  name = "table",
  footer,
  containerClassName,
  tableClassName,
  fixedHeader = false,
  onRowClick,
  actions,
  menuActions,
  rowName,
  pinFirst = false,
  mobileRow,
  mobileGroup,
}: DataTableProps<T>) {
  const isMobile = useIsMobile()
  const [menu, setMenu] = useState<{ row: T; open: boolean } | null>(null)
  const menuItems = (row: T) => [
    ...(menuActions?.(row) ?? []),
    ...(actions?.(row) ?? []),
  ]
  const Actions = isMobile ? RowSheet : RowButtons
  const columns: ColumnDef<T>[] = actions
    ? [
        ...dataColumns,
        {
          header: <span className="sr-only">{t("Actions")}</span>,
          className:
            "w-px border-border text-right max-md:sticky max-md:right-0 max-md:border-l max-md:bg-card max-md:px-1",
          cell: (row) =>
            row === footer ? null : (
              // Not a click on the row itself
              <div onClick={(e) => e.stopPropagation()}>
                <Actions
                  actions={isMobile ? menuItems(row) : actions(row)}
                  name={rowName?.(row)}
                />
              </div>
            ),
        },
      ]
    : dataColumns
  const [search, setSearch] = useViewState(`${name}.search`, "")
  const [sort, setSort] = useViewState(`${name}.sort`, "")
  const [page, setPage] = useViewState(`${name}.page`, "1")
  const [size, setSize] = useViewState(`${name}.size`, String(pageSize))
  const area = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  // Other filters, other rows: whatever page was open means nothing now
  const [shownFilter, setShownFilter] = useState(filterKey)
  if (shownFilter !== filterKey) {
    setShownFilter(filterKey)
    setPage("1")
  }

  const descending = sort.startsWith("-")
  const sortId = descending ? sort.slice(1) : sort
  const sorted = sortId
    ? columns.find((column) => columnId(column) === sortId)
    : undefined

  const found = searchLabel ? searchRows(data, columns, search) : data
  const rows = sorted?.value ? sortRows(found, sorted.value, descending) : found

  const perPage = pageSize === false ? Infinity : Number(size) || pageSize
  const pageCount = Math.max(1, Math.ceil(rows.length / perPage))
  // Rows can disappear, for example by deleting the last one on a page
  const current = Math.min(Math.max(1, Number(page) || 1), pageCount)
  const first = pageCount === 1 ? 0 : (current - 1) * perPage
  const shown = pageCount === 1 ? rows : rows.slice(first, first + perPage)
  const hasPages =
    pageSize !== false && rows.length > Math.min(perPage, pageSize)

  function toggleSort(column: ColumnDef<T>) {
    const id = columnId(column)!
    // Figures and dates start with the largest and latest
    const isNumber = data.some((row) => typeof column.value!(row) === "number")
    const [one, two] = isNumber ? [`-${id}`, id] : [id, `-${id}`]
    // The third click brings back the original order
    setSort(sort === one ? two : sort === two ? "" : one)
    setPage("1")
  }

  function goTo(next: number) {
    setPage(String(next))
    scroller.current?.scrollTo({ top: 0 })
    // Start reading at the top, if that is scrolled away
    const page = area.current?.closest(".app-content")
    const top = area.current?.getBoundingClientRect().top ?? 0
    if (page && top < page.getBoundingClientRect().top) {
      area.current?.scrollIntoView({ block: "start" })
    }
  }

  /** Leaves the browser's own menu for links and selected text. */
  function openMenu(e: MouseEvent, row: T) {
    const onLink = (e.target as Element).closest("a, input")
    if (onLink || window.getSelection()?.toString() || !menuItems(row).length) {
      e.stopPropagation()
      return
    }
    setMenu({ row, open: true })
  }

  const cellClass = (column: ColumnDef<T>, index: number, border: boolean) =>
    cn(
      border && "border-t border-border",
      pinFirst &&
        index === 0 &&
        "border-border max-md:sticky max-md:left-0 max-md:border-r max-md:bg-card",
      column.className
    )

  const nothing = error ? (
    <div role="alert" className="flex flex-col items-center gap-3">
      <p className="text-destructive">{error.message}</p>
      {onRetry ? (
        <Button size="sm" variant="outline" onClick={() => void onRetry()}>
          {t("Try again")}
        </Button>
      ) : null}
    </div>
  ) : data.length > 0 ? (
    <div className="flex flex-col items-center gap-3">
      <p className="break-words">{t("Nothing matches “{0}”", search.trim())}</p>
      <Button size="sm" variant="outline" onClick={() => setSearch("")}>
        {t("Clear search")}
      </Button>
    </div>
  ) : (
    emptyMessage
  )

  return (
    <div
      ref={area}
      className={cn(
        "flex w-full min-w-0 scroll-mt-4 flex-col gap-3",
        fixedHeader && "min-h-0"
      )}
    >
      {searchLabel ? (
        <div className="page-grid shrink-0 items-center gap-y-2">
          <div className="relative @2xl:col-span-6 @5xl:col-span-4">
            <Search
              aria-hidden
              strokeWidth={1.5}
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label={searchLabel}
              placeholder={searchLabel}
              className="pl-9 text-sm"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage("1")
              }}
            />
          </div>
          <div className="flex items-center gap-2 @2xl:col-span-6 @5xl:col-span-8">
            {toolbar}
            <p
              aria-live="polite"
              className={cn(
                "text-sm text-muted-foreground",
                toolbar && "@max-5xl:sr-only"
              )}
            >
              {search.trim() && !loading
                ? t("{0} of {1} found", rows.length, data.length)
                : null}
            </p>
          </div>
        </div>
      ) : null}

      {error && data.length > 0 ? (
        <p className="shrink-0 text-sm text-destructive" role="alert">
          {error.message}
        </p>
      ) : null}

      {isMobile && mobileRow ? (
        <div ref={scroller} aria-busy={loading}>
          <MobileList
            data={shown}
            row={(row) => ({
              onPress: onRowClick && (() => onRowClick(row)),
              ...mobileRow(row),
            })}
            group={sorted ? undefined : mobileGroup}
            actions={menuItems}
            rowName={rowName}
            keyExtractor={keyExtractor}
            footer={footer}
            loading={loading}
            empty={nothing}
          />
        </div>
      ) : (
        <div
          ref={scroller}
          aria-busy={loading}
          className={cn(
            "relative w-full min-w-0 overflow-x-auto rounded-xl border border-border bg-card",
            fixedHeader && "table-scroll",
            containerClassName
          )}
        >
          {loading ? (
            <span role="status" aria-label={t("Loading")} className="sr-only" />
          ) : null}
          <table
            className={cn(
              "w-full caption-bottom border-separate border-spacing-0 text-sm",
              tableClassName
            )}
          >
            <TableHeader className="bg-card">
              <TableRow>
                {columns.map((column, i) => {
                  const direction =
                    column !== sorted
                      ? undefined
                      : descending
                        ? "descending"
                        : "ascending"
                  return (
                    <TableHead
                      key={i}
                      scope="col"
                      aria-sort={
                        columnId(column) ? (direction ?? "none") : undefined
                      }
                      className={cn(
                        "sticky top-0 z-10 border-b border-border bg-card",
                        column.className,
                        "font-sans text-xs font-normal",
                        pinFirst &&
                          i === 0 &&
                          "max-md:left-0 max-md:z-20 max-md:border-r"
                      )}
                    >
                      {columnId(column) ? (
                        <SortButton
                          direction={direction}
                          alignRight={
                            !!column.className?.includes("text-right")
                          }
                          onClick={() => toggleSort(column)}
                        >
                          {column.header}
                        </SortButton>
                      ) : (
                        column.header
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            </TableHeader>
            <ContextMenu
              onOpenChange={(open) =>
                setMenu((prev) => prev && { ...prev, open })
              }
            >
              <ContextMenuTrigger
                asChild
                disabled={isMobile || !(actions || menuActions)}
              >
                <TableBody>
                  {loading ? (
                    [0, 1, 2, 3, 4].map((row) => (
                      <TableRow key={row} className="hover:bg-transparent">
                        {columns.map((column, i) => (
                          <TableCell
                            key={i}
                            className={cellClass(column, i, row > 0)}
                          >
                            <Skeleton
                              className={cn(
                                "my-1 inline-block h-4 align-middle motion-reduce:animate-none",
                                i === 0 ? "w-28 max-w-full" : "w-16 max-w-full"
                              )}
                            />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : shown.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell
                        colSpan={columns.length}
                        className="h-32 px-5 text-center whitespace-normal text-muted-foreground"
                      >
                        {nothing}
                      </TableCell>
                    </TableRow>
                  ) : (
                    shown.map((row, rowIndex) => (
                      <TableRow
                        key={keyExtractor(row)}
                        onClick={onRowClick ? () => onRowClick(row) : undefined}
                        onContextMenu={(e) => openMenu(e, row)}
                        className={cn(
                          "hover:bg-muted/40",
                          menu?.open && menu.row === row && "bg-muted/40",
                          onRowClick && "cursor-pointer"
                        )}
                      >
                        {columns.map((column, i) => (
                          <TableCell
                            key={i}
                            className={cellClass(column, i, rowIndex > 0)}
                          >
                            {column.cell(row, first + rowIndex)}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </ContextMenuTrigger>
              <ContextMenuContent>
                {menu
                  ? menuItems(menu.row).map(
                      ({
                        label,
                        icon: Icon,
                        onSelect,
                        destructive,
                        disabled,
                      }) => (
                        <ContextMenuItem
                          key={label}
                          variant={destructive ? "destructive" : "default"}
                          disabled={disabled}
                          onSelect={onSelect}
                        >
                          <Icon strokeWidth={1.5} />
                          {label}
                        </ContextMenuItem>
                      )
                    )
                  : null}
              </ContextMenuContent>
            </ContextMenu>
            {footer && !loading && shown.length > 0 ? (
              <tfoot className="font-medium">
                <tr>
                  {columns.map((column, i) => (
                    <TableCell key={i} className={cellClass(column, i, true)}>
                      {column.cell(footer, rows.length)}
                    </TableCell>
                  ))}
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      )}

      {hasPages && !loading ? (
        <nav
          aria-label={t("Pages")}
          className="page-grid shrink-0 items-center text-sm text-muted-foreground"
        >
          <p aria-live="polite" className="col-span-4 tabular-nums">
            {t("{0}–{1} of {2}", first + 1, first + shown.length, rows.length)}
          </p>
          <div className="col-span-8 flex items-center justify-end gap-2">
            <span className="max-sm:sr-only">{t("Rows")}</span>
            <Select
              value={String(perPage)}
              onValueChange={(value) => {
                setSize(value)
                setPage("1")
              }}
            >
              <SelectTrigger size="sm" aria-label={t("Rows on a page")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={t("Previous page")}
              disabled={current <= 1}
              onClick={() => goTo(current - 1)}
            >
              <ChevronLeft />
            </Button>
            <span className="whitespace-nowrap tabular-nums">
              {t("{0} of {1}", current, pageCount)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={t("Next page")}
              disabled={current >= pageCount}
              onClick={() => goTo(current + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </nav>
      ) : null}
    </div>
  )
}
