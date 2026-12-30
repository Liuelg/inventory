import { NUMBER_CELL } from "@/components/erp"
import { StatusLabel } from "@/components/StatusLabel"
import { useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { DeleteDialog, Details, ProductLines } from "@/components/inventory"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog.tsx"
import { useDeleteStockout, useStockouts } from "../hooks"
import type { Stockout, StockoutItemPopulated } from "../types"
import { formatVariantLabel } from "@/features/products/utils"
import { Eye, Pencil, Trash2 } from "lucide-react"
import { formatMoment, money } from "@/lib/erp-format"
import { time } from "@/lib/utils"

function getStoreName(store: Stockout["store"]) {
  if (!store) return "–"
  if (typeof store === "string") return store
  return store.name || store._id || "–"
}

function getTotalItems(stockout: Stockout) {
  return stockout.items.reduce((sum, item) => sum + item.quantity, 0)
}

const STATUS_TONE = {
  pending: "pending",
  accepted: "positive",
  rejected: "negative",
} as const

function StatusBadge({ status }: { status: Stockout["status"] }) {
  return (
    <StatusLabel tone={STATUS_TONE[status]}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </StatusLabel>
  )
}

function toLine(item: StockoutItemPopulated) {
  const product = typeof item.item_id === "string" ? null : item.item_id
  return {
    name: product
      ? formatVariantLabel(product, item.price)
      : String(item.item_id),
    image: product?.image,
    amount: `${item.quantity} × ${money(item.price)}`,
  }
}

interface StockoutTableProps {
  onEdit: (stockout: Stockout) => void
}

export function StockoutTable({ onEdit }: StockoutTableProps) {
  const { data: stockouts, isLoading, error, refetch } = useStockouts()
  const remove = useDeleteStockout()
  const [deleting, setDeleting] = useState<Stockout | null>(null)
  const [viewing, setViewing] = useState<Stockout | null>(null)

  const columns: ColumnDef<Stockout>[] = [
    {
      header: "ID",
      value: (s) => s._id.slice(-6),
      cell: (s) => (
        <span className="font-sans text-[13px] text-muted-foreground">
          {s._id.slice(-6)}
        </span>
      ),
    },
    {
      header: "Store",
      value: (s) => getStoreName(s.store),
      cell: (s) => <span className="font-medium">{getStoreName(s.store)}</span>,
    },
    {
      header: "Items",
      value: getTotalItems,
      cell: (s) => (
        <button
          type="button"
          aria-label={`${getTotalItems(s)} items, view details`}
          className="rounded-sm underline-offset-3 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          onClick={(e) => {
            e.stopPropagation()
            setViewing(s)
          }}
        >
          {getTotalItems(s).toLocaleString("en-US")}
        </button>
      ),
      className: NUMBER_CELL,
    },
    {
      header: "Status",
      value: (s) => s.status,
      cell: (s) => <StatusBadge status={s.status} />,
    },
    {
      header: "Date",
      value: (s) => time(s.date),
      cell: (s) => formatMoment(s.date),
    },
  ]

  return (
    <div className="page-fill-body gap-4">
      <DataTable
        data={stockouts ?? []}
        columns={columns}
        actions={(s) => [
          { label: "View details", icon: Eye, onSelect: () => setViewing(s) },
          { label: "Edit", icon: Pencil, onSelect: () => onEdit(s) },
          {
            label: "Delete",
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(s),
          },
        ]}
        rowName={(s) => `Stockout ${s._id.slice(-6)}`}
        keyExtractor={(s) => s._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search="Search store, status or ID"
        emptyMessage="No stockouts yet. Add the first one."
        fixedHeader
      />

      {deleting ? (
        <DeleteDialog
          title={`Delete stockout ${deleting._id.slice(-6)}?`}
          description="The record is deleted for good. This can't be undone."
          onConfirm={() => remove.mutate(deleting._id)}
          onClose={() => setDeleting(null)}
        />
      ) : null}

      <Dialog open={!!viewing} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Stockout {viewing?._id.slice(-6)}</DialogTitle>
            <DialogDescription>
              Sent {formatMoment(viewing?.date)}
            </DialogDescription>
          </DialogHeader>

          {viewing ? (
            <div className="flex flex-col gap-4">
              <Details
                items={[
                  { label: "Store", value: getStoreName(viewing.store) },
                  {
                    label: "Status",
                    value: <StatusBadge status={viewing.status} />,
                  },
                  { label: "Items", value: String(getTotalItems(viewing)) },
                  { label: "Note", value: viewing.note, wide: true },
                ]}
              />
              <ProductLines items={viewing.items.map(toLine)} />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
