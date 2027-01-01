import { useState } from "react"
import { Pencil, Plus } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { DataTable, type ColumnDef } from "@/components/Table.tsx"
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
import { PageHeader } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { useCompanies, useUpdateCompany } from "../hooks"
import type { PlatformCompany } from "../types"
import { CompanyForm } from "./CompanyForm"
import { t } from "@/lib/i18n"

export function CompanyList() {
  const { data: companies, isLoading, error, refetch } = useCompanies()
  const update = useUpdateCompany()
  // null: closed, "new": adding, otherwise the company being edited
  const [form, setForm] = useState<PlatformCompany | "new" | null>(null)
  const [suspending, setSuspending] = useState<PlatformCompany | null>(null)

  const columns: ColumnDef<PlatformCompany>[] = [
    {
      header: t("Code"),
      value: (company) => company.code,
      cell: (company) => (
        <span className="font-sans font-medium">{company.code}</span>
      ),
      className: "w-[140px]",
    },
    {
      header: t("Name"),
      value: (company) => company.name,
      cell: (company) => company.name,
    },
    {
      header: t("Status"),
      value: (company) => (company.isActive ? t("Active") : t("Suspended")),
      cell: (company) => (
        <span className="flex items-center gap-2.5">
          <Switch
            aria-label={t("{0} can sign in", company.name)}
            checked={company.isActive}
            disabled={update.isPending}
            onCheckedChange={(isActive) =>
              isActive
                ? update.mutate({ id: company.id, payload: { isActive } })
                : setSuspending(company)
            }
          />
          {company.isActive ? t("Active") : t("Suspended")}
        </span>
      ),
      className: "w-[180px]",
    },
  ]

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Companies")}
        description={t("Each company has its own accounts, products and sales")}
      >
        <Button onClick={() => setForm("new")}>
          <Plus data-icon="inline-start" />
          {t("Add company")}
        </Button>
      </PageHeader>
      {update.error ? (
        <p className="text-sm text-destructive" role="alert">
          {update.error.message}
        </p>
      ) : null}
      <DataTable
        data={companies ?? []}
        columns={columns}
        actions={(company) => [
          { label: t("Edit"), icon: Pencil, onSelect: () => setForm(company) },
        ]}
        rowName={(company) => company.name}
        keyExtractor={(company) => company.id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search companies")}
        emptyMessage={t("No companies yet")}
      />

      {form ? (
        <CompanyForm
          editing={form === "new" ? null : form}
          onClose={() => setForm(null)}
        />
      ) : null}

      <AlertDialog
        open={Boolean(suspending)}
        onOpenChange={() => setSuspending(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("Suspend {0}?", suspending?.name)}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                "Everyone in this company is signed out and can't sign in until you reactivate it. Its data is kept."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (suspending) {
                  update.mutate({
                    id: suspending.id,
                    payload: { isActive: false },
                  })
                }
              }}
            >
              {t("Suspend")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
