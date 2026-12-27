import { formatAmount, formatDay, plural } from "@/lib/format"
import { StatusLabel } from "@/components/StatusLabel"
import { useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx"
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
import { Pencil, Trash2, Eye } from "lucide-react"

function getStoreName(store: Stockout["store"]) {
  if (!store) return "-"
  if (typeof store === "string") return store
  return store.name || store._id || "-"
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

function ItemRow({ item }: { item: StockoutItemPopulated }) {
  const product = typeof item.item_id === "string" ? null : item.item_id
  const name: string = product
    ? formatVariantLabel(product, item.price)
    : String(item.item_id)
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border py-3 text-sm">
      <span className="font-medium">{name}</span>
      <span className="shrink-0 font-mono text-[13px] text-muted-foreground tabular-nums">
        {item.quantity} × {formatAmount(item.price)}
      </span>
    </div>
  )
}

interface StockoutTableProps {
  onEdit: (stockout: Stockout) => void
}

export function StockoutTable({ onEdit }: StockoutTableProps) {
  const { data: stockouts, isLoading } = useStockouts()
  const remove = useDeleteStockout()
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [viewing, setViewing] = useState<Stockout | null>(null)

  const columns: ColumnDef<Stockout>[] = [
    {
      header: "ID",
      cell: (s) => (
        <span className="font-mono text-xs text-muted-foreground">
          {s._id.slice(-6)}
        </span>
      ),
      className: "w-[80px]",
    },
    {
      header: "Store",
      cell: (s) => getStoreName(s.store),
    },
    {
      header: "Items",
      cell: (s) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-auto px-2 py-0.5 text-xs font-medium"
          onClick={() => setViewing(s)}
        >
          {getTotalItems(s)} items
        </Button>
      ),
      className: "w-[80px] text-right",
    },
    {
      header: "Status",
      cell: (s) => <StatusBadge status={s.status} />,
      className: "w-[100px]",
    },
    {
      header: "Date",
      cell: (s) =>
        s.date ? new Date(s.date).toLocaleDateString() : "-",
      className: "w-[120px]",
    },
    {
      header: "Actions",
      className: "w-[120px] text-right",
      cell: (s) => (
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            title="View Items"
            onClick={() => setViewing(s)}
          >
            <Eye />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onEdit(s)}>
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => setDeleteId(s._id)}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="page-fill-body gap-4">
      <DataTable
        data={stockouts ?? []}
        columns={columns}
        keyExtractor={(s) => s._id}
        loading={isLoading}
        emptyMessage="No stockouts yet"
        fixedHeader
        mobileRow={(s) => ({
          name: `stockout to ${getStoreName(s.store)}`,
          title: getStoreName(s.store),
          detail: `${formatDay(s.date)} · ${plural(getTotalItems(s), "item")}`,
          note: <StatusBadge status={s.status} />,
          onPress: () => setViewing(s),
          actions: [
            { label: "Edit", icon: Pencil, onSelect: () => onEdit(s) },
            {
              label: "Delete",
              icon: Trash2,
              destructive: true,
              onSelect: () => setDeleteId(s._id),
            },
          ],
        })}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this stockout?</AlertDialogTitle>
            <AlertDialogDescription>
              This action permanently deletes this stockout record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteId(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteId) remove.mutate(deleteId)
                setDeleteId(null)
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!viewing} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Stockout</DialogTitle>
            <DialogDescription>
              Products sent to this store
            </DialogDescription>
          </DialogHeader>

          {viewing ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Store</p>
                  <p className="font-medium">{getStoreName(viewing.store)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <StatusBadge status={viewing.status} />
                </div>
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-medium">
                    {formatDay(viewing.date)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Items</p>
                  <p className="font-medium">{getTotalItems(viewing)}</p>
                </div>
              </div>

              {viewing.note ? (
                <div className="text-sm">
                  <p className="text-muted-foreground">Note</p>
                  <p className="font-medium">{viewing.note}</p>
                </div>
              ) : null}

              <div className="flex flex-col">
                <p className="pb-2 text-sm font-medium">Products</p>
                {viewing.items.map((item, idx) => (
                  <ItemRow key={idx} item={item} />
                ))}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
