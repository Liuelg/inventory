import { useNavigate } from "react-router-dom"
import { StatusLabel } from "@/components/StatusLabel"
import { useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { RowLink } from "@/components/erp"
import { DeleteDialog } from "@/components/inventory"
import { Pencil, Trash2 } from "lucide-react"
import { useDeleteStore, useStores } from "../hooks"
import type { Store } from "../types"
import { t } from "@/lib/i18n"

const CURRENCY_NAMES: Record<string, string> = {
  usd: "USD",
  birr: t("Birr"),
  eur: "EUR",
  visa: "USD Visa",
  gbp: "GBP",
}

function getManagerLabel(store: Store) {
  // Prefer sales person (store staff) over manager_id
  const sp = store.salesPerson
  if (sp?.name) return sp.name

  const manager = store.manager_id
  if (!manager) return "–"
  if (typeof manager === "string") return manager
  if (manager.name && manager.email) return `${manager.name} (${manager.email})`
  return manager.name || manager.email || manager._id || "–"
}

interface StoreTableProps {
  onEdit: (store: Store) => void
}

export function StoreTable({ onEdit }: StoreTableProps) {
  const navigate = useNavigate()
  const { data: stores, isLoading, error, refetch } = useStores()
  const remove = useDeleteStore()
  const [deleting, setDeleting] = useState<Store | null>(null)

  const columns: ColumnDef<Store>[] = [
    {
      header: t("Code"),
      value: (store) => store.code,
      cell: (store) => (
        <span className="font-sans text-[13px]">{store.code || "–"}</span>
      ),
    },
    {
      header: t("Name"),
      value: (store) => store.name,
      cell: (store) => (
        <RowLink to={`/stores/${store._id}`}>{store.name}</RowLink>
      ),
    },
    {
      header: t("Address"),
      value: (store) => store.address,
      cell: (store) => store.address || "–",
    },
    {
      header: t("Currency"),
      value: (store) => store.defaultCurrency,
      cell: (store) => CURRENCY_NAMES[store.defaultCurrency ?? ""] ?? "–",
    },
    {
      header: "PEDS",
      value: (store) => (store.pedsEnabled ? 1 : 0),
      cell: (store) =>
        store.pedsEnabled ? (
          <StatusLabel tone="positive">{t("On")}</StatusLabel>
        ) : (
          t("Off")
        ),
    },
    {
      header: t("Manager"),
      value: (store) => {
        const label = getManagerLabel(store)
        return label === "–" ? undefined : label
      },
      cell: (store) => getManagerLabel(store),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={stores ?? []}
        columns={columns}
        actions={(store) => [
          { label: t("Edit"), icon: Pencil, onSelect: () => onEdit(store) },
          {
            label: t("Delete"),
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(store),
          },
        ]}
        mobileRow={(store) => ({
          title: store.name,
          detail: [store.code, store.address].filter(Boolean).join(" · "),
          onPress: () => navigate(`/stores/${store._id}`),
        })}
        rowName={(store) => store.name}
        keyExtractor={(store) => store._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search stores")}
        emptyMessage={t("No stores yet. Add the first one.")}
      />

      {deleting ? (
        <DeleteDialog
          title={t("Delete {0}?", deleting.name)}
          description={t(
            "The store is deleted for good. This can't be undone."
          )}
          onConfirm={() => remove.mutate(deleting._id)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
