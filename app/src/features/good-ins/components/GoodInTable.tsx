import { formatAmount, plural } from "@/lib/format"
import { NUMBER_CELL } from "@/components/erp"
import { Details, ProductLines } from "@/components/inventory"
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
import { Check, Eye, X } from "lucide-react"
import { time } from "@/lib/utils"
import { formatMoment, money } from "@/lib/erp-format"
import { t } from "@/lib/i18n"

function getStoreName(store: Stockout["store"]) {
  if (!store) return "–"
  if (typeof store === "string") return store
  return store.name || store._id || "–"
}

function getUserName(user: Stockout["accepted_by"] | Stockout["created_by"]) {
  if (!user) return "–"
  if (typeof user === "string") return user
  return user.name || user.email || "–"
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

function toLine(item: StockoutItemPopulated) {
  const product = typeof item.item_id === "string" ? null : item.item_id
  return {
    name: product
      ? `${product.name} (${item.price}${product.price?.currency ? " " + product.price.currency : ""})`
      : String(item.item_id),
    image: product?.image,
    amount: `${item.quantity} × ${money(item.price)}`,
  }
}

export function GoodInTable() {
  const { data: stockouts, isLoading, error, refetch } = useStockouts()
  const { data: session } = useAuthSession()
  const isAdmin = session?.role === "admin"
  const accept = useAcceptStockout()
  const reject = useRejectStockout()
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
      header: t("Store"),
      value: (s) => getStoreName(s.store),
      cell: (s) => <span className="font-medium">{getStoreName(s.store)}</span>,
    },
    {
      header: t("Items"),
      value: getTotalItems,
      cell: (s) => (
        <button
          type="button"
          aria-label={t("{0} items, view details", getTotalItems(s))}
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
      header: t("Total"),
      value: getTotalAmount,
      cell: (s) => money(getTotalAmount(s)),
      className: NUMBER_CELL,
    },
    {
      header: t("Status"),
      value: (s) => s.status,
      cell: (s) => <StatusBadge status={s.status} />,
    },
    {
      header: t("Date"),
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
          ...(s.status === "pending" && !isAdmin
            ? [
                {
                  label: t("Accept"),
                  icon: Check,
                  onSelect: () => {
                    if (session?.id) {
                      accept.mutate({ id: s._id, accepted_by: session.id })
                    }
                  },
                },
                {
                  label: t("Reject"),
                  icon: X,
                  destructive: true,
                  onSelect: () => reject.mutate(s._id),
                },
              ]
            : []),
          {
            label: t("View details"),
            icon: Eye,
            onSelect: () => setViewing(s),
          },
        ]}
        mobileRow={(s) => ({
          title: isAdmin
            ? getStoreName(s.store)
            : plural(getTotalItems(s), "item"),
          detail: isAdmin
            ? `${formatMoment(s.date)} · ${plural(getTotalItems(s), "item")}`
            : formatMoment(s.date),
          value: formatAmount(getTotalAmount(s)),
          note: <StatusBadge status={s.status} />,
        })}
        rowName={(s) => t("Stock {0}", s._id.slice(-6))}
        keyExtractor={(s) => s._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search store, status or ID")}
        emptyMessage={t("No incoming stock yet")}
        fixedHeader
        onRowClick={(s) => setViewing(s)}
      />

      <Dialog open={!!viewing} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("Stock {0}", viewing?._id.slice(-6))}</DialogTitle>
            <DialogDescription>
              {t("Sent from the warehouse {0}", formatMoment(viewing?.date))}
            </DialogDescription>
          </DialogHeader>

          {viewing ? (
            <div className="flex flex-col gap-4">
              <Details
                items={[
                  { label: t("Store"), value: getStoreName(viewing.store) },
                  {
                    label: t("Status"),
                    value: <StatusBadge status={viewing.status} />,
                  },
                  { label: t("Items"), value: String(getTotalItems(viewing)) },
                  {
                    label: t("Total amount"),
                    value: money(getTotalAmount(viewing)),
                  },
                  {
                    label: t("Accepted by"),
                    value:
                      viewing.status === "accepted" &&
                      viewing.accepted_by &&
                      getUserName(viewing.accepted_by),
                  },
                  {
                    label: t("Accepted"),
                    value:
                      viewing.status === "accepted" &&
                      viewing.accepted_at &&
                      formatMoment(viewing.accepted_at, true),
                  },
                  { label: t("Note"), value: viewing.note, wide: true },
                ]}
              />
              <ProductLines items={viewing.items.map(toLine)} />

              {viewing.status === "pending" && !isAdmin ? (
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    className="text-destructive"
                    onClick={() => {
                      reject.mutate(viewing._id)
                      setViewing(null)
                    }}
                  >
                    <X data-icon="inline-start" />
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
                    <Check data-icon="inline-start" />
                    {t("Accept")}
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
