import { formatDate, formatDateTime } from "@/lib/date"
import { formatAmount, formatDay, plural } from "@/lib/format"
import { FormActions } from "@/components/ui/form-actions"
import { StatusLabel } from "@/components/StatusLabel"
import { useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog.tsx"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import {
  useAcceptStockout,
  useRejectStockout,
  useStockouts,
} from "@/features/stockouts/hooks"
import type {
  Stockout,
  StockoutItemPopulated,
} from "@/features/stockouts/types"
import { Eye, Check, X } from "lucide-react"
import { ProductImageCell } from "@/components/ProductImageCell"
import { t } from "@/lib/i18n"

function getStoreName(store: Stockout["store"]) {
  if (!store) return "-"
  if (typeof store === "string") return store
  return store.name || store._id || "-"
}

function getUserName(user: Stockout["accepted_by"] | Stockout["created_by"]) {
  if (!user) return "-"
  if (typeof user === "string") return user
  return user.name || user.email || "-"
}

function getTotalItems(stockout: Stockout) {
  return stockout.items.reduce((sum, item) => sum + item.quantity, 0)
}

function getTotalAmount(stockout: Stockout) {
  return stockout.items.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0
  )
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
  const name = product
    ? `${product.name} (${item.price}${product.price?.currency ? " " + product.price.currency : ""})`
    : String(item.item_id)
  const image =
    typeof item.item_id === "string" ? undefined : item.item_id.image
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border py-2 text-sm">
      <div className="flex items-center gap-3">
        <ProductImageCell image={image} altName={name || t("Product image")} />
        <span className="font-medium">{name}</span>
      </div>
      <span className="shrink-0 font-mono text-[13px] text-muted-foreground tabular-nums">
        {item.quantity} × {formatAmount(item.price)}
      </span>
    </div>
  )
}

export function GoodInTable() {
  const { data: stockouts, isLoading } = useStockouts()
  const { data: session } = useAuthSession()
  const isAdmin = session?.role === "admin"
  const accept = useAcceptStockout()
  const reject = useRejectStockout()
  const [viewing, setViewing] = useState<Stockout | null>(null)

  const columns: ColumnDef<Stockout>[] = [
    {
      header: "ID",
      cell: (s) => <span className="font-medium">{s._id.slice(-6)}</span>,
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
          onClick={(e) => {
            e.stopPropagation()
            setViewing(s)
          }}
        >
          {t("{0} items", getTotalItems(s))}
        </Button>
      ),
      className: "w-[80px] text-right",
    },
    {
      header: t("Total"),
      cell: (s) => getTotalAmount(s).toFixed(2),
      className: "w-[100px] text-right whitespace-nowrap",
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
      className: "w-[140px] text-right",
      cell: (s) => {
        const isPending = s.status === "pending"
        return (
          <div
            className="flex justify-end gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {isPending && !isAdmin ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-primary"
                  title={t("Accept")}
                  onClick={() => {
                    if (session?.id) {
                      accept.mutate({ id: s._id, accepted_by: session.id })
                    }
                  }}
                >
                  <Check />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  title={t("Reject")}
                  onClick={() => reject.mutate(s._id)}
                >
                  <X />
                </Button>
              </>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              title={t("View Details")}
              onClick={() => setViewing(s)}
            >
              <Eye />
            </Button>
          </div>
        )
      },
    },
  ]

  const viewingTotal = viewing
    ? viewing.items.reduce((sum, item) => sum + item.quantity * item.price, 0)
    : 0

  return (
    <div className="page-fill-body gap-4">
      <DataTable
        data={stockouts ?? []}
        columns={columns}
        keyExtractor={(s) => s._id}
        loading={isLoading}
        emptyMessage={t("No stock has been sent yet")}
        fixedHeader
        onRowClick={(s) => setViewing(s)}
        mobileRow={(s) => ({
          name: t("delivery to {0}", getStoreName(s.store)),
          title: isAdmin
            ? getStoreName(s.store)
            : plural(getTotalItems(s), "item"),
          detail: isAdmin
            ? `${formatDay(s.date)} · ${plural(getTotalItems(s), "item")}`
            : formatDay(s.date),
          value: formatAmount(getTotalAmount(s)),
          note: <StatusBadge status={s.status} />,
          onPress: () => setViewing(s),
        })}
      />

      <Dialog open={!!viewing} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{t("Stock in")}</DialogTitle>
            <DialogDescription>
              {t("Sent from the warehouse")}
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
                  <p className="text-muted-foreground">{t("Total")}</p>
                  <p className="font-medium">{formatAmount(viewingTotal)}</p>
                </div>
              </div>

              {viewing.status === "accepted" && viewing.accepted_by ? (
                <div className="text-sm">
                  <p className="text-muted-foreground">{t("Accepted by")}</p>
                  <p className="font-medium">
                    {getUserName(viewing.accepted_by)}
                  </p>
                </div>
              ) : null}
              {viewing.status === "accepted" && viewing.accepted_at ? (
                <div className="text-sm">
                  <p className="text-muted-foreground">{t("Accepted at")}</p>
                  <p className="font-medium">
                    {formatDateTime(viewing.accepted_at)}
                  </p>
                </div>
              ) : null}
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

              {viewing.status === "pending" && !isAdmin ? (
                <FormActions>
                  <Button
                    variant="outline"
                    className="text-destructive"
                    onClick={() => {
                      reject.mutate(viewing._id)
                      setViewing(null)
                    }}
                  >
                    <X className="mr-1 size-4" />
                    {t("Reject")}
                  </Button>
                  <Button
                    onClick={() => {
                      if (session?.id) {
                        accept.mutate({
                          id: viewing._id,
                          accepted_by: session.id,
                        })
                        setViewing(null)
                      }
                    }}
                  >
                    <Check className="mr-1 size-4" />
                    {t("Accept")}
                  </Button>
                </FormActions>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
