import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowRight, Copy, Plus } from "lucide-react"
import {
  FilterSelect,
  NUMBER_CELL,
  PageHeader,
  RowLink,
} from "@/components/erp"
import { StatusLabel } from "@/components/StatusLabel"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useViewState } from "@/lib/view-state"
import { formatDay, money } from "@/lib/erp-format"
import { EmployeeForm } from "../components/EmployeeForm"
import { useDepartments, useEmployees } from "../hooks"
import { CONTRACT_LABELS, type Employee } from "../types"

const columns: ColumnDef<Employee>[] = [
  {
    header: "Name",
    value: (e) => e.name,
    cell: (e) => (
      <span className="flex flex-col">
        <span>
          <RowLink to={`/hr/employees/${e._id}`}>{e.name}</RowLink>
        </span>
        <span className="text-xs text-muted-foreground">{e.employeeNo}</span>
      </span>
    ),
  },
  {
    header: "Department",
    value: (e) => e.department?.name,
    cell: (e) => e.department?.name ?? "–",
  },
  {
    header: "Position",
    value: (e) => e.position,
    cell: (e) => e.position || "–",
  },
  { header: "Phone", value: (e) => e.phone, cell: (e) => e.phone || "–" },
  {
    header: "Contract",
    value: (e) => CONTRACT_LABELS[e.contractType],
    cell: (e) => (
      <span className="flex flex-col">
        {CONTRACT_LABELS[e.contractType]}
        {e.contractEnd ? (
          <span className="text-xs text-muted-foreground">
            Until {formatDay(e.contractEnd)}
          </span>
        ) : null}
      </span>
    ),
  },
  {
    header: "Salary (birr)",
    value: (e) => e.baseSalary,
    cell: (e) => money(e.baseSalary),
    className: NUMBER_CELL,
  },
  {
    header: "Status",
    value: (e) => (e.status === "active" ? "Working" : "Left"),
    cell: (e) => (
      <StatusLabel tone={e.status === "active" ? "positive" : "neutral"}>
        {e.status === "active" ? "Working" : "Left"}
      </StatusLabel>
    ),
  },
]

export function EmployeesPage() {
  const navigate = useNavigate()
  const { data: employees = [], isLoading, error, refetch } = useEmployees()
  const { data: departments = [] } = useDepartments()
  const [search, setSearch] = useViewState("search", "")
  const [department, setDepartment] = useViewState("department", "all")
  const [status, setStatus] = useViewState("status", "active")
  const [adding, setAdding] = useState(false)

  const query = search.trim().toLowerCase()
  const rows = employees.filter(
    (e) =>
      (status === "all" || e.status === status) &&
      (department === "all" || e.department?._id === department) &&
      [e.name, e.employeeNo, e.position, e.phone].some((value) =>
        value?.toLowerCase().includes(query)
      )
  )
  const working = employees.filter((e) => e.status === "active").length

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title="Employees"
        description={isLoading ? "Loading" : `${working} working here`}
      >
        <Button onClick={() => setAdding(true)}>
          <Plus data-icon="inline-start" />
          Add employee
        </Button>
      </PageHeader>
      <div className="page-row gap-y-2">
        <Input
          type="search"
          aria-label="Search employees"
          placeholder="Search name, number or phone"
          className="text-sm @2xl:col-span-6 @5xl:col-span-4"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <FilterSelect
          label="Department"
          className="col-span-6 w-full @2xl:col-span-3"
          value={department}
          onChange={setDepartment}
          options={[
            { value: "all", label: "All departments" },
            ...departments.map((d) => ({ value: d._id, label: d.name })),
          ]}
        />
        <FilterSelect
          label="Status"
          className="col-span-6 w-full @2xl:col-span-3 @5xl:col-span-2"
          value={status}
          onChange={setStatus}
          options={[
            { value: "active", label: "Working" },
            { value: "left", label: "Left" },
            { value: "all", label: "Everyone" },
          ]}
        />
      </div>
      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(e) => e._id}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        filterKey={[query, department, status].join()}
        pinFirst
        emptyMessage={
          employees.length === 0
            ? "No employees yet. Add the first one."
            : "Nobody matches these filters"
        }
        menuActions={(e) => [
          {
            label: "Open",
            icon: ArrowRight,
            onSelect: () => navigate(`/hr/employees/${e._id}`),
          },
          ...(e.phone
            ? [
                {
                  label: "Copy phone number",
                  icon: Copy,
                  onSelect: () => void navigator.clipboard?.writeText(e.phone!),
                },
              ]
            : []),
        ]}
        onRowClick={(e) => navigate(`/hr/employees/${e._id}`)}
      />
      {adding ? <EmployeeForm onClose={() => setAdding(false)} /> : null}
    </div>
  )
}
