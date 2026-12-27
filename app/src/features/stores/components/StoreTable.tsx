import { StatusLabel } from "@/components/StatusLabel"
import { useState } from "react"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Pencil, Trash2 } from "lucide-react"
import { useDeleteStore, useStores } from "../hooks"
import type { Store } from "../types"
import { Link, useNavigate } from "react-router-dom"
import { t } from "@/lib/i18n"

function getManagerLabel(store: Store) {
  // Prefer sales person (store staff) over manager_id
  const sp = store.salesPerson
  if (sp?.name) return sp.name

  const manager = store.manager_id
  if (!manager) return "-"
  if (typeof manager === "string") return manager
  if (manager.name && manager.email) return `${manager.name} (${manager.email})`
  return manager.name || manager.email || manager._id || "-"
}

interface StoreTableProps {
  onEdit: (store: Store) => void
}

export function StoreTable({ onEdit }: StoreTableProps) {
  const { data: stores, isLoading } = useStores()
  const remove = useDeleteStore()
  const navigate = useNavigate()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const columns: ColumnDef<Store>[] = [
    {
      header: t("Code"),
      cell: (store) => (
        <span className="font-mono font-medium">{store.code || "-"}</span>
      ),
      className: "w-[80px]",
    },
    {
      header: t("Name"),
      cell: (store) => (
        <Link
          to={`/stores/${store._id}`}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {store.name}
        </Link>
      ),
    },
    {
      header: t("Address"),
      cell: (store) => store.address || "-",
    },
    {
      header: t("Currency"),
      cell: (store) =>
        store.defaultCurrency ? (
          <span className="font-mono text-xs uppercase">
            {store.defaultCurrency}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">-</span>
        ),
      className: "w-[80px]",
    },
    {
      header: "PEDS",
      cell: (store) =>
        store.pedsEnabled ? (
          <StatusLabel tone="positive">{t("On")}</StatusLabel>
        ) : (
          <span className="text-xs text-muted-foreground">-</span>
        ),
      className: "w-[60px]",
    },
    {
      header: t("Manager"),
      cell: (store) => getManagerLabel(store),
    },
    {
      header: t("Actions"),
      className: "w-[120px] text-right",
      cell: (store) => (
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => onEdit(store)}>
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => setDeleteId(store._id)}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={stores ?? []}
        columns={columns}
        keyExtractor={(store) => store._id}
        loading={isLoading}
        emptyMessage={t("No stores yet")}
        mobileRow={(store) => ({
          name: store.name,
          title: store.name,
          detail: [store.code, store.address].filter(Boolean).join(" · "),
          onPress: () => navigate(`/stores/${store._id}`),
          actions: [
            { label: t("Edit"), icon: Pencil, onSelect: () => onEdit(store) },
            {
              label: t("Delete"),
              icon: Trash2,
              destructive: true,
              onSelect: () => setDeleteId(store._id),
            },
          ],
        })}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete this store?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("This action permanently deletes this store.")}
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
    </div>
  )
}
