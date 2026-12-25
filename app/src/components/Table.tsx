import * as React from "react"
import { cn } from "@/lib/utils"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"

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
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  emptyMessage = "Nothing here yet",
  loading = false,
  containerClassName,
  tableClassName,
  fixedHeader = false,
  onRowClick,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div
          role="status"
          aria-label="Loading"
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
      <table className={cn("w-full caption-bottom border-separate border-spacing-0 text-sm", tableClassName)}>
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

/* ------------------------------------------------------------------ */
/*  Demo                                                               */
/* ------------------------------------------------------------------ */

interface Invoice {
  invoice: string
  paymentStatus: string
  totalAmount: string
  paymentMethod: string
}

const invoices: Invoice[] = [
  { invoice: "INV001", paymentStatus: "Paid", totalAmount: "$250.00", paymentMethod: "Credit Card" },
  { invoice: "INV002", paymentStatus: "Pending", totalAmount: "$150.00", paymentMethod: "PayPal" },
  { invoice: "INV003", paymentStatus: "Unpaid", totalAmount: "$350.00", paymentMethod: "Bank Transfer" },
  { invoice: "INV004", paymentStatus: "Paid", totalAmount: "$450.00", paymentMethod: "Credit Card" },
  { invoice: "INV005", paymentStatus: "Paid", totalAmount: "$550.00", paymentMethod: "PayPal" },
  { invoice: "INV006", paymentStatus: "Pending", totalAmount: "$200.00", paymentMethod: "Bank Transfer" },
  { invoice: "INV007", paymentStatus: "Unpaid", totalAmount: "$300.00", paymentMethod: "Credit Card" },
]

const invoiceColumns: ColumnDef<Invoice>[] = [
  { header: "Invoice", cell: (r) => r.invoice, className: "w-[100px]" },
  { header: "Status", cell: (r) => r.paymentStatus },
  { header: "Method", cell: (r) => r.paymentMethod },
  { header: "Amount", cell: (r) => r.totalAmount, className: "text-right" },
]

export function TableDemo() {
  return (
    <div className="flex flex-col">
      <DataTable
        data={invoices}
        columns={invoiceColumns}
        keyExtractor={(r) => r.invoice}
      />
    </div>
  )
}
