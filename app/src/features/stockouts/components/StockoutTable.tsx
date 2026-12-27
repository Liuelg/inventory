import { formatDate } from "@/lib/date"
import {
  ITEM_COUNT_LABEL,
  formatAmount,
  formatDay,
  plural,
} from "@/lib/format"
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
import { t } from "@/lib/i18n"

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
      {t(status.charAt(0).toUpperCase() + status.slice(1))}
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
      header: t("Store"),
      cell: (s) => getStoreName(s.store),
    },
    {
      header: t("Items"),
      cell: (s) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-auto px-2 py-0.5 text-xs font-medium"
          onClick={() => setViewing(s)}
        >
          {t("{0} items", getTotalItems(s))}
        </Button>
      ),
      className: "w-[80px] text-right",
    },
    {
      header: t("Status"),
      cell: (s) => <StatusBadge status={s.status} />,
      className: "w-[100px]",
    },
    {
      header: t("Date"),
      cell: (s) =>
        s.date ? formatDate(s.date) : "-",
      className: "w-[120px]",
    },
    {
      header: t("Actions"),
      className: "w-[120px] text-right",
      cell: (s) => (
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            title={t("View Items")}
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
        emptyMessage={t("No stockouts yet")}
        fixedHeader
        mobileRow={(s) => ({
          name: t("stockout to {0}", getStoreName(s.store)),
          title: getStoreName(s.store),
          detail: `${formatDay(s.date)} · ${plural(getTotalItems(s), "item")}`,
          note: <StatusBadge status={s.status} />,
          onPress: () => setViewing(s),
          actions: [
            { label: t("Edit"), icon: Pencil, onSelect: () => onEdit(s) },
            {
              label: t("Delete"),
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
            <AlertDialogTitle>{t("Delete this stockout?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("This action permanently deletes this stockout record.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteId(null)}>
              {t("Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteId) remove.mutate(deleteId)
                setDeleteId(null)
              }}
            >
              {t("Delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!viewing} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{t("Stockout")}</DialogTitle>
            <DialogDescription>
              {t("Products sent to this store")}
            </DialogDescription>
          </DialogHeader>

          {viewing ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">{t("Store")}</p>
                  <p className="font-medium">{getStoreName(viewing.store)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("Status")}</p>
                  <StatusBadge status={viewing.status} />
                </div>
                <div>
                  <p className="text-muted-foreground">{t("Date")}</p>
                  <p className="font-medium">{formatDay(viewing.date)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{ITEM_COUNT_LABEL}</p>
                  <p className="font-medium">{getTotalItems(viewing)}</p>
                </div>
              </div>

              {viewing.note ? (
                <div className="text-sm">
                  <p className="text-muted-foreground">{t("Note")}</p>
                  <p className="font-medium">{viewing.note}</p>
                </div>
              ) : null}

              <div className="flex flex-col">
                <p className="pb-2 text-sm font-medium">{t("Products")}</p>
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
