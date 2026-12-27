import { StatusLabel } from "@/components/StatusLabel"
import { useState } from "react"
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
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useAccounts, useDeleteAccount, useUpdateAccount } from "../hooks"
import type { AccountUser } from "../types"
import { Trash2, UserCheck, UserX } from "lucide-react"
import { t } from "@/lib/i18n"

const ROLE_LABELS: Record<string, string> = {
  admin: t("Admin"),
  sales: t("Sales"),
  stock: t("Stockroom"),
}

export function AccountTable() {
  const { data: accounts, isLoading } = useAccounts()
  const { data: session } = useAuthSession()
  const update = useUpdateAccount()
  const remove = useDeleteAccount()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  function toggleActive(user: AccountUser) {
    if (user._id === session?.id) return
    update.mutate({
      id: user._id,
      payload: { is_active: !user.is_active },
    })
  }

  const columns: ColumnDef<AccountUser>[] = [
    {
      header: t("Name"),
      cell: (u) => <span className="font-medium">{u.name}</span>,
    },
    { header: t("Email"), cell: (u) => u.email || "-" },
    { header: t("Role"), cell: (u) => ROLE_LABELS[u.role] ?? u.role },
    {
      header: t("Phone"),
      cell: (u) => u.phone || "-",
    },
    {
      header: t("Store"),
      cell: (u) =>
        typeof u.store === "object" && u.store ? u.store.name : "-",
    },
    {
      header: t("Status"),
      className: "w-[100px]",
      cell: (u) => (
        <StatusLabel tone={u.is_active !== false ? "positive" : "neutral"}>
          {u.is_active !== false ? t("Active") : t("Inactive")}
        </StatusLabel>
      ),
    },
    {
      header: t("Actions"),
      className: "w-[180px] text-right",
      cell: (u) => {
        const isSelf = u._id === session?.id
        const isActive = u.is_active !== false
        return (
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isSelf || update.isPending}
              onClick={() => toggleActive(u)}
              className={
                isActive
                  ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                  : undefined
              }
            >
              {isActive ? t("Deactivate") : t("Activate")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={isSelf || remove.isPending}
              onClick={() => setDeleteId(u._id)}
              className="text-destructive hover:bg-destructive/10"
            >
              {t("Delete")}
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={accounts ?? []}
        columns={columns}
        keyExtractor={(u) => u._id}
        loading={isLoading}
        emptyMessage={t("No accounts yet")}
        mobileRow={(u) => {
          const isSelf = u._id === session?.id
          const isActive = u.is_active !== false
          const store = typeof u.store === "object" ? u.store?.name : undefined
          return {
            name: u.name,
            title: u.name,
            detail: [ROLE_LABELS[u.role] ?? u.role, store, u.email || u.phone]
              .filter(Boolean)
              .join(" · "),
            note: isActive ? undefined : (
              <StatusLabel tone="neutral">{t("Inactive")}</StatusLabel>
            ),
            actions: isSelf
              ? undefined
              : [
                  {
                    label: isActive ? t("Deactivate") : t("Activate"),
                    icon: isActive ? UserX : UserCheck,
                    disabled: update.isPending,
                    onSelect: () => toggleActive(u),
                  },
                  {
                    label: t("Delete"),
                    icon: Trash2,
                    destructive: true,
                    disabled: remove.isPending,
                    onSelect: () => setDeleteId(u._id),
                  },
                ],
          }
        }}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete this account?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                "This action permanently deletes this user account. This cannot be undone."
              )}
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
