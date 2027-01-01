import { plural } from "@/lib/format"
import { useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import {
  ConfirmDialog,
  Field,
  FormDialog,
  NUMBER_CELL,
  PageHeader,
} from "@/components/erp"
import { AvatarStack } from "@/components/AvatarStack"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { hrApi } from "../api"
import { useDepartments, useEmployees, useRefreshHr } from "../hooks"
import type { Department } from "../types"
import { t } from "@/lib/i18n"

function DepartmentForm({
  department,
  onClose,
}: {
  department?: Department
  onClose: () => void
}) {
  const refresh = useRefreshHr()
  const [name, setName] = useState(department?.name ?? "")
  return (
    <FormDialog
      title={department ? t("Rename department") : t("Add department")}
      onSubmit={async () => {
        await hrApi.saveDepartment(name, department?._id)
        await refresh()
      }}
      onClose={onClose}
    >
      <Field
        label={t("Name")}
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
    </FormDialog>
  )
}

export function DepartmentsPage() {
  const refresh = useRefreshHr()
  const { data: departments = [], isLoading, error, refetch } = useDepartments()
  const { data: employees = [] } = useEmployees()
  const [editing, setEditing] = useState<Department | "new" | null>(null)
  const [deleting, setDeleting] = useState<Department | null>(null)

  const columns: ColumnDef<Department>[] = [
    {
      header: t("Department"),
      value: (d) => d.name,
      cell: (d) => <span className="font-medium">{d.name}</span>,
    },
    {
      header: t("Working here"),
      value: (d) => d.employees,
      cell: (d) => (
        <span className="flex items-center justify-end gap-3">
          <AvatarStack
            names={employees
              .filter(
                (e) => e.status === "active" && e.department?._id === d._id
              )
              .map((e) => e.name)}
          />
          {d.employees}
        </span>
      ),
      className: NUMBER_CELL,
    },
  ]

  return (
    <div className="page-grid gap-y-5">
      <PageHeader title={t("Departments")}>
        <Button onClick={() => setEditing("new")}>
          <Plus data-icon="inline-start" />
          {t("Add department")}
        </Button>
      </PageHeader>
      <DataTable
        data={departments}
        columns={columns}
        actions={(d) => [
          { label: t("Rename"), icon: Pencil, onSelect: () => setEditing(d) },
          {
            label: t("Delete"),
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(d),
          },
        ]}
        mobileRow={(d) => ({
          title: d.name,
          detail: plural(d.employees, "employee"),
          onPress: () => setEditing(d),
        })}
        rowName={(d) => d.name}
        keyExtractor={(d) => d._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search={t("Search departments")}
        emptyMessage={t("No departments yet")}
      />
      {editing ? (
        <DepartmentForm
          department={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          title={t("Delete {0}?", deleting.name)}
          description={t("Only a department without employees can be deleted.")}
          confirmLabel={t("Delete")}
          destructive
          onConfirm={async () => {
            await hrApi.deleteDepartment(deleting._id)
            await refresh()
          }}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  )
}
