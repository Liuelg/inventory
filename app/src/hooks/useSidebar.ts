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
  HomeIcon,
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
import { t } from "@/lib/i18n"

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
    title: t("Inventory & Sales"),
    icon: Box,
    color: "var(--module-inventory)",
    items: [
      item(t("My store"), "/my-store", Store, ["sales"], true),
      item(t("Dashboard"), "/dashboard", Gauge, ["admin"], true),
      item(t("Categories"), "/category", ListIcon, ["admin", "stock"]),
      item(t("Products"), "/products", Package, ["admin", "stock"]),
      item(t("Stores"), "/stores", Building2, ["admin"]),
      item(t("Sales"), "/sales", ShoppingCart, ["admin", "sales"]),
      item(t("Tax invoices"), "/tax-invoices", ReceiptText, ["admin", "sales"]),
      item(t("Stock in"), "/good-ins", Truck, ["admin", "sales"]),
      item(t("Stockouts"), "/stockouts", ArrowUpFromLine, ["admin", "stock"]),
      item(t("Reports"), "/reports", BarChart3, ["admin", "sales"]),
    ],
  },
  {
    id: "hr",
    title: t("HR Management"),
    icon: UsersRound,
    color: "var(--module-hr)",
    items: [
      item(t("Employees"), "/hr/employees", UsersRound, ["admin", "hr"]),
      item(t("Departments"), "/hr/departments", Network, ["admin", "hr"]),
    ],
  },
  {
    id: "attendance",
    title: t("Attendance"),
    icon: Clock,
    color: "var(--module-attendance)",
    items: [item(t("Attendance"), "/attendance", Fingerprint, ["admin", "hr"])],
  },
  {
    id: "payroll",
    title: t("Payroll"),
    icon: Wallet,
    color: "var(--module-payroll)",
    items: [
      item(t("Monthly payroll"), "/payroll/runs", ScrollText, [
        "admin",
        "hr",
        "finance",
      ]),
      item(t("Advances"), "/payroll/advances", HandCoins, [
        "admin",
        "hr",
        "finance",
      ]),
      item(t("Tax and pension"), "/payroll/settings", Settings2, [
        "admin",
        "finance",
      ]),
    ],
  },
  {
    id: "finance",
    title: t("Finance"),
    icon: ChartNoAxesCombined,
    color: "var(--module-finance)",
    items: [
      item(t("Overview"), "/finance/overview", Scale, ["admin", "finance"]),
      item(t("Expenses and income"), "/finance/entries", NotebookText, [
        "admin",
        "finance",
      ]),
      item(t("Concession and MAG"), "/finance/concession", PlaneTakeoff, [
        "admin",
        "finance",
      ]),
    ],
  },
  {
    id: "reports",
    title: t("Reports"),
    icon: BarChart3,
    color: "var(--module-reports)",
    items: [
      item(t("Sales and stock"), "/business-reports/sales", BarChart3, [
        "admin",
        "finance",
      ]),
      item(t("Financial"), "/business-reports/financial", Scale, [
        "admin",
        "finance",
      ]),
      item(t("Income"), "/business-reports/income", BanknoteArrowDown, [
        "admin",
        "finance",
      ]),
      item(t("Expenses"), "/business-reports/expenses", BanknoteArrowUp, [
        "admin",
        "finance",
      ]),
      item(t("Employees"), "/business-reports/employees", UsersRound, [
        "admin",
        "finance",
      ]),
      item(t("Payroll"), "/business-reports/payroll", ScrollText, [
        "admin",
        "finance",
      ]),
    ],
  },
  {
    id: "administration",
    title: t("Administration"),
    icon: ShieldCheck,
    color: "var(--module-administration)",
    items: [item(t("Accounts"), "/accounts", Users, ["admin"])],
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

/** Is this the page itself, or one below it? */
export const isPathIn = (pathname: string, to: string) =>
  pathname === to || pathname.startsWith(`${to}/`)

function isActive(item: SidebarNavItem, pathname: string) {
  return item.end ? pathname === item.to : isPathIn(pathname, item.to)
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

/** Without the tax invoices where those are not in use */
function useShownPages() {
  const { pathname } = useLocation()
  const { data: session } = useAuthSession()
  const { modules } = useCurrentModule()
  const usesInventory = modules.some((m) => m.id === "inventory")
  const { data: einvoicing } = useEInvoicingStatus(usesInventory)
  const showTaxInvoices =
    session?.role === "admin" ? einvoicing?.enabled : einvoicing?.myStoreEnabled

  return (module: ErpModule): SidebarNavItemResolved[] =>
    module.items
      .filter((i) => i.to !== "/tax-invoices" || showTaxInvoices)
      .map((i) => ({ ...i, isActive: isActive(i, pathname) }))
}

export function useSidebarNavItems(): SidebarNavItemResolved[] {
  const { data: session } = useAuthSession()
  const role = (session?.role as UserRole) || "stock"
  const { modules, current } = useCurrentModule()
  const shownPages = useShownPages()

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

  const items = shownPages(module)
  if (modules.length === 1) return items
  return [
    {
      title: t("All modules"),
      to: "/",
      icon: LayoutGrid,
      tooltip: t("All modules"),
      roles: [role],
      isActive: false,
    },
    ...items,
  ]
}

// Most used first; everything else is behind "More"
const PHONE_PRIORITY = [
  "/my-store",
  "/sales",
  "/stockouts",
  "/products",
  "/good-ins",
  "/reports",
  "/category",
]

/**
 * The phone's bottom bar: Home and the most used pages of the module that is
 * open, with its other pages and the other modules in the "More" menu.
 */
export function usePhoneNav() {
  const { pathname } = useLocation()
  const { data: session } = useAuthSession()
  const { modules, current } = useCurrentModule()
  const shownPages = useShownPages()

  const rank = (to: string) => {
    const index = PHONE_PRIORITY.indexOf(to)
    return index === -1 ? PHONE_PRIORITY.length : index
  }
  const pagesOf = (module: ErpModule) =>
    shownPages(module)
      // On a phone this is Home
      .filter(({ to }) => to !== "/dashboard")
      .sort((a, b) => rank(a.to) - rank(b.to))

  const open =
    current ??
    (modules.length === 1 || session?.role === "admin" ? modules[0] : undefined)
  const others = modules
    .filter((m) => m !== open)
    .map((m) => ({
      to: pagesOf(m)[0].to,
      title: m.title,
      icon: m.icon,
      color: m.color,
      isActive: false,
    }))
  if (modules.length === 1) {
    const pages = pagesOf(modules[0])
    return {
      title: modules[0].title,
      primary: pages.slice(0, 4),
      rest: pages.slice(4),
      modules: [],
    }
  }

  const home = {
    to: "/",
    title: t("Home"),
    icon: HomeIcon,
    isActive: pathname === "/" || pathname === "/dashboard",
  }
  const pages = open ? pagesOf(open) : others
  return {
    title: open?.title,
    primary: [home, ...pages.slice(0, 3)],
    rest: open ? pages.slice(3) : [],
    modules: others,
  }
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
