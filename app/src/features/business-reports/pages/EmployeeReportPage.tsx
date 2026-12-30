import { FileSpreadsheet } from "lucide-react"
import { NUMBER_CELL, PageHeader, Stats } from "@/components/erp"
import { DataTable, type ColumnDef } from "@/components/Table"
import { Button } from "@/components/ui/button"
import { useEmployees } from "@/features/hr/hooks"
import { CONTRACT_LABELS, type Employee } from "@/features/hr/types"
import { time } from "@/lib/utils"
import { exportSheets, formatDay, money, today } from "@/lib/erp-format"

type Row = {
  name: string
  employees: number
  salaries: number
  allowances: number
}

const allowances = (employee: Employee) =>
  employee.allowances.reduce((sum, a) => sum + a.amount, 0)

function byDepartment(employees: Employee[]) {
  const rows = new Map<string, Row>()
  for (const employee of employees) {
    const name = employee.department?.name ?? "No department"
    const row = rows.get(name) ?? {
      name,
      employees: 0,
      salaries: 0,
      allowances: 0,
    }
    row.employees += 1
    row.salaries += employee.baseSalary
    row.allowances += allowances(employee)
    rows.set(name, row)
  }
  return [...rows.values()].sort((a, b) => b.salaries - a.salaries)
}

const columns: ColumnDef<Row>[] = [
  {
    header: "Department",
    value: (r) => r.name,
    cell: (r) => <span className="font-medium">{r.name}</span>,
  },
  {
    header: "Employees",
    value: (r) => r.employees,
    cell: (r) => r.employees,
    className: NUMBER_CELL,
  },
  {
    header: "Salaries (birr)",
    value: (r) => r.salaries,
    cell: (r) => money(r.salaries),
    className: NUMBER_CELL,
  },
  {
    header: "Allowances (birr)",
    value: (r) => r.allowances,
    cell: (r) => money(r.allowances),
    className: NUMBER_CELL,
  },
]

const contractColumns: ColumnDef<Employee>[] = [
  {
    header: "Employee",
    value: (e) => e.name,
    cell: (e) => <span className="font-medium">{e.name}</span>,
  },
  {
    header: "Contract",
    value: (e) => CONTRACT_LABELS[e.contractType],
    cell: (e) => CONTRACT_LABELS[e.contractType],
  },
  {
    header: "Ends",
    value: (e) => time(e.contractEnd),
    cell: (e) => formatDay(e.contractEnd),
  },
]

export function EmployeeReportPage() {
  const { data: employees = [], isLoading, error, refetch } = useEmployees()
  const working = employees.filter((e) => e.status === "active")
  const rows = byDepartment(working)
  const year = today().slice(0, 4)
  const soon = new Date(Date.parse(today()) + 60 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)
  const ending = working
    .filter((e) => e.contractEnd && e.contractEnd <= soon)
    .sort((a, b) => a.contractEnd!.localeCompare(b.contractEnd!))

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title="Employee report"
        description="Everyone working here now"
      >
        <Button
          variant="outline"
          disabled={employees.length === 0}
          onClick={() =>
            exportSheets(`employees_${today()}.xlsx`, {
              Employees: employees.map((e) => ({
                Number: e.employeeNo,
                Name: e.name,
                Department: e.department?.name ?? "",
                Position: e.position ?? "",
                Phone: e.phone ?? "",
                Contract: CONTRACT_LABELS[e.contractType],
                Started: e.startDate,
                "Contract ends": e.contractEnd ?? "",
                Status: e.status === "active" ? "Working" : "Left",
                "Last day": e.endDate ?? "",
                Salary: e.baseSalary,
                Allowances: allowances(e),
              })),
              Departments: rows.map((r) => ({
                Department: r.name,
                Employees: r.employees,
                Salaries: r.salaries,
                Allowances: r.allowances,
              })),
            })
          }
        >
          <FileSpreadsheet data-icon="inline-start" strokeWidth={1.5} />
          Excel
        </Button>
      </PageHeader>
      <Stats
        loading={isLoading}
        items={[
          { label: "Employees", value: String(working.length) },
          {
            label: "Monthly salaries",
            value: money(rows.reduce((sum, r) => sum + r.salaries, 0)),
            note: "Birr, before allowances",
          },
          {
            label: `Joined in ${year}`,
            value: String(
              employees.filter((e) => e.startDate.startsWith(year)).length
            ),
          },
          {
            label: `Left in ${year}`,
            value: String(
              employees.filter((e) => e.endDate?.startsWith(year)).length
            ),
          },
        ]}
      />
      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(r) => r.name}
        error={error}
        onRetry={refetch}
        loading={isLoading}
        emptyMessage="No employees yet"
      />
      {ending.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-medium">
            Contracts ended or ending within 60 days
          </h2>
          <DataTable
            data={ending}
            name="contracts"
            columns={contractColumns}
            keyExtractor={(e) => e._id}
          />
        </section>
      ) : null}
    </div>
  )
}
