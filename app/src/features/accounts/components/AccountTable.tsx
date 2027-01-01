import { Trash2 } from "lucide-react"
import { RowLink } from "@/components/erp"
import { Switch } from "@/components/ui/switch"
import { useState } from "react"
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
import { ROLE_LABELS, type AccountUser } from "../types"
import { LinkForm } from "./LinkForm"
import { t } from "@/lib/i18n"

const roleOf = (u: AccountUser) => ROLE_LABELS[u.role] ?? u.role
const storeOf = (u: AccountUser) =>
  typeof u.store === "object" ? u.store?.name : undefined

export function AccountTable() {
  const { data: accounts, isLoading, error, refetch } = useAccounts()
  const { data: session } = useAuthSession()
  const update = useUpdateAccount()
  const remove = useDeleteAccount()
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [linking, setLinking] = useState<AccountUser | null>(null)

  const canSignIn = (u: AccountUser) => (
    <Switch
      aria-label={t("{0} can sign in", u.name)}
      checked={u.is_active !== false}
      disabled={u._id === session?.id || update.isPending}
      onCheckedChange={(is_active) =>
        update.mutate({ id: u._id, payload: { is_active } })
      }
    />
  )

  const columns: ColumnDef<AccountUser>[] = [
    {
      header: t("Employee"),
      value: (u) => [u.name, u.employee?.employeeNo].filter(Boolean).join(" "),
      cell: (u) => (
        <span className="flex flex-col">
          {u.employee ? (
            <span>
              <RowLink to={`/hr/employees/${u.employee._id}`}>{u.name}</RowLink>
            </span>
          ) : (
            <span className="font-medium">{u.name}</span>
          )}
          {u.employee || u.role === "admin" ? (
            <span className="text-xs text-muted-foreground">
              {u.employee?.employeeNo ?? t("Not linked")}
            </span>
          ) : (
            <button
              type="button"
              aria-label={t("Link {0} to an employee", u.name)}
              className="self-start rounded-sm text-xs underline underline-offset-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => setLinking(u)}
            >
              {t("Link to employee")}
            </button>
          )}
        </span>
      ),
    },
    {
      header: t("Signs in with"),
      value: (u) => [u.email, u.phone].filter(Boolean).join(" "),
      cell: (u) => (
        <span className="flex flex-col">
          {u.email ? <span>{u.email}</span> : null}
          {u.phone ? <span>{u.phone}</span> : null}
        </span>
      ),
    },
    {
      header: t("Role"),
      value: (u) => [roleOf(u), storeOf(u)].filter(Boolean).join(" "),
      cell: (u) => (
        <span className="flex flex-col">
          <span>{roleOf(u)}</span>
          {storeOf(u) ? (
            <span className="text-xs text-muted-foreground">{storeOf(u)}</span>
          ) : null}
        </span>
      ),
    },
    {
      header: t("Status"),
      value: (u) => (u.is_active !== false ? t("Active") : t("Inactive")),
      cell: (u) => (
        <span className="flex items-center gap-2.5">
          {canSignIn(u)}
          {u.is_active !== false ? t("Active") : t("Inactive")}
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={accounts ?? []}
        columns={columns}
        actions={(u) => [
          {
            label: t("Delete"),
            icon: Trash2,
            destructive: true,
            disabled: u._id === session?.id || remove.isPending,
            onSelect: () => setDeleteId(u._id),
          },
        ]}
        mobileRow={(u) => ({
          title: u.name,
          detail: [roleOf(u), storeOf(u), u.email || u.phone]
            .filter(Boolean)
            .join(" · "),
          note: u.is_active === false ? t("Inactive") : undefined,
          control: canSignIn(u),
        })}
        rowName={(u) => u.name}
        keyExtractor={(u) => u._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search accounts")}
        pinFirst
        emptyMessage={t("No accounts yet")}
      />

      {linking ? (
        <LinkForm account={linking} onClose={() => setLinking(null)} />
      ) : null}

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Are you sure?")}</AlertDialogTitle>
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
              className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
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
