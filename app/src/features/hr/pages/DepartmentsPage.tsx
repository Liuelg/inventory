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
      title={department ? "Rename department" : "Add department"}
      onSubmit={async () => {
        await hrApi.saveDepartment(name, department?._id)
        await refresh()
      }}
      onClose={onClose}
    >
      <Field
        label="Name"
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
      header: "Department",
      value: (d) => d.name,
      cell: (d) => <span className="font-medium">{d.name}</span>,
    },
    {
      header: "Working here",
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
      <PageHeader title="Departments">
        <Button onClick={() => setEditing("new")}>
          <Plus data-icon="inline-start" />
          Add department
        </Button>
      </PageHeader>
      <DataTable
        data={departments}
        columns={columns}
        actions={(d) => [
          { label: "Rename", icon: Pencil, onSelect: () => setEditing(d) },
          {
            label: "Delete",
            icon: Trash2,
            destructive: true,
            onSelect: () => setDeleting(d),
          },
        ]}
        rowName={(d) => d.name}
        keyExtractor={(d) => d._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        search="Search departments"
        emptyMessage="No departments yet"
      />
      {editing ? (
        <DepartmentForm
          department={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          description="Only a department without employees can be deleted."
          confirmLabel="Delete"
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
