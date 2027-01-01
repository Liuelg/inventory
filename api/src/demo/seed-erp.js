import Department from "../models/Department.js";
import Employee from "../models/Employee.js";
import FinanceEntry from "../models/FinanceEntry.js";
import PayrollRun from "../models/PayrollRun.js";
import SalaryAdvance from "../models/SalaryAdvance.js";
import { DEFAULT_SETTINGS, payLine, payTotals } from "../services/payroll.js";

const pad = (n) => String(n).padStart(2, "0");
const day = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const HOUSE = { name: "House", amount: 1000, taxable: true };
const TRANSPORT = { name: "Transport", amount: 600, taxable: false };

// Fictional people: name, department, position, salary, years employed
const PEOPLE = [
  ["Abebe Kebede", "Workshop", "Leather cutter", 12000, 4],
  ["Dawit Haile", "Workshop", "Stitcher", 9500, 2],
  ["Meron Tadesse", "Workshop", "Finisher", 8800, 1],
  ["Sara Tesfaye", "Sales", "Shop manager", 18500, 5],
  ["Yonas Girma", "Sales", "Salesperson", 9000, 1],
  ["ሄለን አለሙ", "Office", "Accountant", 22000, 3],
  ["Bethel Assefa", "Office", "HR officer", 16000, 2],
];

/** Staff, last month's paid payroll and expenses. This month's payroll is left to try out. */
export async function seedErpData(now = new Date()) {
  const daysAgo = (n) => day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n));
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
  const period = day(lastMonthEnd).slice(0, 7);

  const departments = await Department.create(["Workshop", "Sales", "Office"].map((name) => ({ name })));
  const idOf = new Map(departments.map((d) => [d.name, d._id]));
  const employees = await Employee.create(PEOPLE.map(([name, department, position, baseSalary, years], index) => ({
    employeeNo: `EMP-${String(index + 1).padStart(3, "0")}`,
    name,
    department: idOf.get(department),
    position,
    phone: `+25191100000${index + 1}`,
    baseSalary,
    allowances: [HOUSE, TRANSPORT],
    ...(position === "Accountant" ? { role: "finance" } : position === "HR officer" ? { role: "hr" } : {}),
    startDate: `${now.getFullYear() - years}-02-01`,
    // One contract about to end, for the employee report
    ...(index === 2 ? { contractType: "fixed_term", contractEnd: daysAgo(-30) } : {}),
    records: index === 0 ? [{ date: daysAgo(40), type: "training", note: "Safety training", createdBy: "Hana HR" }] : [],
  })));

  const advance = await SalaryAdvance.create({
    employee: employees[0]._id, date: `${period}-05`, amount: 3000, monthlyRepayment: 1000,
    note: "School fees", createdBy: "Hana HR",
  });
  const staff = await Employee.find().sort({ name: 1 }).populate("department", "name").lean();
  const settings = structuredClone(DEFAULT_SETTINGS);
  const lines = staff.map((employee) => payLine({
    employee, period, settings,
    advances: advance.employee.equals(employee._id) ? [advance] : [],
  }));
  await PayrollRun.create({
    period, settings, lines, totals: payTotals(lines), status: "paid", createdBy: "Hana HR",
    approvedBy: "Fikru Finance", approvedAt: lastMonthEnd, paidBy: "Fikru Finance", paidOn: day(lastMonthEnd),
  });
  advance.repaid = lines.reduce((total, line) => total + line.advance, 0);
  await advance.save();

  const entry = (kind, ago, category, amount, party, paymentMethod = "bank") =>
    ({ kind, date: daysAgo(ago), category, amount, party, paymentMethod, createdBy: "Fikru Finance" });
  const entries = await FinanceEntry.create([
    entry("expense", 25, "Rent", 45000, "Building owner"),
    entry("expense", 18, "Stock purchases", 210000, "Hide supplier"),
    entry("expense", 9, "Electricity and water", 6200, "Utility office"),
    entry("expense", 3, "Transport", 3500, "Delivery driver", "cash"),
    entry("income", 6, "Services", 8000, "Repair customer", "cash"),
  ]);

  return { employees: employees.length, payrolls: 1, expensesAndIncome: entries.length };
}
