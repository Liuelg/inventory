import { useState } from "react"
import { Pencil, Plus } from "lucide-react"
import { StatusLabel } from "@/components/StatusLabel"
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
import { Button } from "@/components/ui/button"
import { useCompanies, useUpdateCompany } from "../hooks"
import type { PlatformCompany } from "../types"
import { CompanyForm } from "./CompanyForm"

export function CompanyList() {
  const { data: companies, isLoading, error } = useCompanies()
  const update = useUpdateCompany()
  // null: closed, "new": adding, otherwise the company being edited
  const [form, setForm] = useState<PlatformCompany | "new" | null>(null)
  const [suspending, setSuspending] = useState<PlatformCompany | null>(null)

  const columns: ColumnDef<PlatformCompany>[] = [
    {
      header: "Code",
      cell: (company) => (
        <span className="font-mono font-medium">{company.code}</span>
      ),
      className: "w-[140px]",
    },
    { header: "Name", cell: (company) => company.name },
    {
      header: "Status",
      cell: (company) => (
        <StatusLabel tone={company.isActive ? "positive" : "neutral"}>
          {company.isActive ? "Active" : "Suspended"}
        </StatusLabel>
      ),
      className: "w-[140px]",
    },
    {
      header: "Actions",
      className: "w-[180px] text-right",
      cell: (company) => (
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Edit ${company.name}`}
            onClick={() => setForm(company)}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={update.isPending}
            onClick={() =>
              company.isActive
                ? setSuspending(company)
                : update.mutate({ id: company.id, payload: { isActive: true } })
            }
          >
            {company.isActive ? "Suspend" : "Reactivate"}
          </Button>
        </div>
      ),
    },
  ]

  const problem = error ?? update.error

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <h1 className="text-[28px] leading-tight font-medium">Companies</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Each company has its own accounts, products and sales
          </p>
        </div>
        <Button onClick={() => setForm("new")} className="w-full sm:w-auto">
          <Plus data-icon="inline-start" />
          Add company
        </Button>
      </div>
      {problem ? (
        <p className="text-destructive text-sm" role="alert">
          {problem.message}
        </p>
      ) : null}
      <DataTable
        data={companies ?? []}
        columns={columns}
        keyExtractor={(company) => company.id}
        loading={isLoading}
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
            <AlertDialogTitle>Suspend {suspending?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Everyone in this company is signed out and can't sign in until you
              reactivate it. Its data is kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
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
              Suspend
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
