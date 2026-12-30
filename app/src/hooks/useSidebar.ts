import type { LucideIcon } from "lucide-react"
import {
  ArrowUpFromLine,
  BanknoteArrowDown,
  BanknoteArrowUp,
  BarChart3,
  Box,
  Building2,
  ChartNoAxesCombined,
  Clock,
  Fingerprint,
  Gauge,
  HandCoins,
  LayoutGrid,
  ListIcon,
  Network,
  NotebookText,
  Package,
  PlaneTakeoff,
  ReceiptText,
  Scale,
  ScrollText,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react"
import { useLocation } from "react-router-dom"
import { useEInvoicingStatus } from "@/features/einvoices/hooks"
import { useAuthSession } from "./use-auth-session.ts"

export type UserRole = "admin" | "sales" | "stock" | "hr" | "finance"

export type SidebarNavItem = {
  title: string
  to: string
  icon: LucideIcon
  tooltip: string
  end?: boolean
  roles: UserRole[]
}

export type ErpModule = {
  id: string
  title: string
  icon: LucideIcon
  /** A color from index.css, used for the icon and a faint card tint */
  color: string
  items: SidebarNavItem[]
}

const item = (
  title: string,
  to: string,
  icon: LucideIcon,
  roles: UserRole[],
  end?: boolean
): SidebarNavItem => ({ title, to, icon, tooltip: title, roles, end })

export const ERP_MODULES: ErpModule[] = [
  {
    id: "inventory",
    title: "Inventory & Sales",
    icon: Box,
    color: "var(--module-inventory)",
    items: [
      item("My store", "/my-store", Store, ["sales"], true),
      item("Dashboard", "/dashboard", Gauge, ["admin"], true),
      item("Categories", "/category", ListIcon, ["admin", "stock"]),
      item("Products", "/products", Package, ["admin", "stock"]),
      item("Stores", "/stores", Building2, ["admin"]),
      item("Sales", "/sales", ShoppingCart, ["admin", "sales"]),
      item("Tax invoices", "/tax-invoices", ReceiptText, ["admin", "sales"]),
      item("Stock in", "/good-ins", Truck, ["admin", "sales"]),
      item("Stockouts", "/stockouts", ArrowUpFromLine, ["admin", "stock"]),
      item("Reports", "/reports", BarChart3, ["admin", "sales"]),
    ],
  },
  {
    id: "hr",
    title: "HR Management",
    icon: UsersRound,
    color: "var(--module-hr)",
    items: [
      item("Employees", "/hr/employees", UsersRound, ["admin", "hr"]),
      item("Departments", "/hr/departments", Network, ["admin", "hr"]),
    ],
  },
  {
    id: "attendance",
    title: "Attendance",
    icon: Clock,
    color: "var(--module-attendance)",
    items: [item("Attendance", "/attendance", Fingerprint, ["admin", "hr"])],
  },
  {
    id: "payroll",
    title: "Payroll",
    icon: Wallet,
    color: "var(--module-payroll)",
    items: [
      item("Monthly payroll", "/payroll/runs", ScrollText, [
        "admin",
        "hr",
        "finance",
      ]),
      item("Advances", "/payroll/advances", HandCoins, [
        "admin",
        "hr",
        "finance",
      ]),
      item("Tax and pension", "/payroll/settings", Settings2, [
        "admin",
        "finance",
      ]),
    ],
  },
  {
    id: "finance",
    title: "Finance",
    icon: ChartNoAxesCombined,
    color: "var(--module-finance)",
    items: [
      item("Overview", "/finance/overview", Scale, ["admin", "finance"]),
      item("Expenses and income", "/finance/entries", NotebookText, [
        "admin",
        "finance",
      ]),
      item("Concession and MAG", "/finance/concession", PlaneTakeoff, [
        "admin",
        "finance",
      ]),
    ],
  },
  {
    id: "reports",
    title: "Reports",
    icon: BarChart3,
    color: "var(--module-reports)",
    items: [
      item("Sales and stock", "/business-reports/sales", BarChart3, [
        "admin",
        "finance",
      ]),
      item("Financial", "/business-reports/financial", Scale, [
        "admin",
        "finance",
      ]),
      item("Income", "/business-reports/income", BanknoteArrowDown, [
        "admin",
        "finance",
      ]),
      item("Expenses", "/business-reports/expenses", BanknoteArrowUp, [
        "admin",
        "finance",
      ]),
      item("Employees", "/business-reports/employees", UsersRound, [
        "admin",
        "finance",
      ]),
      item("Payroll", "/business-reports/payroll", ScrollText, [
        "admin",
        "finance",
      ]),
    ],
  },
  {
    id: "administration",
    title: "Administration",
    icon: ShieldCheck,
    color: "var(--module-administration)",
    items: [item("Accounts", "/accounts", Users, ["admin"])],
  },
]

export type SidebarNavItemResolved = SidebarNavItem & { isActive: boolean }

/** The modules a role can open, each with only the pages it can open. */
export function getModulesForRole(role: string): ErpModule[] {
  return ERP_MODULES.map((module) => ({
    ...module,
    items: module.items.filter((i) => i.roles.includes(role as UserRole)),
  })).filter((module) => module.items.length > 0)
}

function isActive(item: SidebarNavItem, pathname: string) {
  return (
    pathname === item.to || (!item.end && pathname.startsWith(`${item.to}/`))
  )
}

/** The module the current page belongs to; none on the ERP home. */
export function useCurrentModule() {
  const { pathname } = useLocation()
  const { data: session } = useAuthSession()
  const modules = getModulesForRole(session?.role ?? "stock")
  return {
    modules,
    current: modules.find((m) => m.items.some((i) => isActive(i, pathname))),
  }
}

export function useSidebarNavItems(): SidebarNavItemResolved[] {
  const { pathname } = useLocation()
  const { data: session } = useAuthSession()
  const role = (session?.role as UserRole) || "stock"
  const { modules, current } = useCurrentModule()

  const usesInventory = modules.some((m) => m.id === "inventory")
  const { data: einvoicing } = useEInvoicingStatus(usesInventory)
  const showTaxInvoices =
    role === "admin" ? einvoicing?.enabled : einvoicing?.myStoreEnabled

  // Sales and stock accounts have a single module and never see the ERP home
  const module = current ?? (modules.length === 1 ? modules[0] : undefined)
  if (!module) {
    return modules.map((m) => ({
      title: m.title,
      to: m.items[0].to,
      icon: m.icon,
      tooltip: m.title,
      roles: [role],
      isActive: false,
    }))
  }

  const items = module.items
    .filter((i) => i.to !== "/tax-invoices" || showTaxInvoices)
    .map((i) => ({ ...i, isActive: isActive(i, pathname) }))
  if (modules.length === 1) return items
  return [
    {
      title: "All modules",
      to: "/",
      icon: LayoutGrid,
      tooltip: "All modules",
      roles: [role],
      isActive: false,
    },
    ...items,
  ]
}

export function getDefaultRouteForRole(role: UserRole | string): string {
  switch (role) {
    case "sales":
      return "/my-store"
    case "stock":
      return "/stockouts"
    default:
      return "/"
  }
}
