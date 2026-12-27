import type { LucideIcon } from "lucide-react"
import {
  ArrowUpFromLine,
  BarChart3,
  Building2,
  HomeIcon,
  ListIcon,
  Package,
  ReceiptText,
  ShoppingCart,
  Store,
  Truck,
  Users,
} from "lucide-react"
import { useLocation } from "react-router-dom"
import { useEInvoicingStatus } from "@/features/einvoices/hooks"
import { useAuthSession } from "./use-auth-session.ts"

export type UserRole = "admin" | "sales" | "stock"

export type SidebarNavItem = {
  title: string
  to: string
  icon: LucideIcon
  tooltip: string
  end?: boolean
  roles: UserRole[]
}

const SIDEBAR_NAV_ITEMS: SidebarNavItem[] = [
  {
    title: "My store",
    to: "/my-store",
    icon: Store,
    tooltip: "My store",
    end: true,
    roles: ["sales"],
  },
  {
    title: "Home",
    to: "/",
    icon: HomeIcon,
    tooltip: "Home",
    end: true,
    roles: ["admin"],
  },
  {
    title: "Accounts",
    to: "/accounts",
    icon: Users,
    tooltip: "Accounts",
    roles: ["admin"],
  },
  {
    title: "Categories",
    to: "/category",
    icon: ListIcon,
    tooltip: "Categories",
    roles: ["admin", "stock"],
  },
  {
    title: "Products",
    to: "/products",
    icon: Package,
    tooltip: "Products",
    roles: ["admin", "stock"],
  },
  {
    title: "Stores",
    to: "/stores",
    icon: Building2,
    tooltip: "Stores",
    roles: ["admin"],
  },
  {
    title: "Sales",
    to: "/sales",
    icon: ShoppingCart,
    tooltip: "Sales",
    roles: ["admin", "sales"],
  },
  {
    title: "Tax invoices",
    to: "/tax-invoices",
    icon: ReceiptText,
    tooltip: "Tax invoices",
    roles: ["admin", "sales"],
  },
  {
    title: "Stock in",
    to: "/good-ins",
    icon: Truck,
    tooltip: "Stock in",
    roles: ["admin", "sales"],
  },
  {
    title: "Stockouts",
    to: "/stockouts",
    icon: ArrowUpFromLine,
    tooltip: "Stockouts",
    roles: ["admin", "stock"],
  },
  {
    title: "Reports",
    to: "/reports",
    icon: BarChart3,
    tooltip: "Reports",
    roles: ["admin", "sales"],
  },
]

export type SidebarNavItemResolved = SidebarNavItem & { isActive: boolean }

export function useSidebarNavItems(): SidebarNavItemResolved[] {
  const { pathname } = useLocation()
  const { data: session } = useAuthSession()
  const role = (session?.role as UserRole) || "stock"

  const { data: einvoicing } = useEInvoicingStatus()
  const showTaxInvoices =
    role === "admin" ? einvoicing?.enabled : einvoicing?.myStoreEnabled

  const allowedItems = SIDEBAR_NAV_ITEMS.filter(
    (item) =>
      item.roles.includes(role) &&
      (item.to !== "/tax-invoices" || showTaxInvoices)
  )

  return allowedItems.map((item) => ({
    ...item,
    isActive: item.end
      ? pathname === item.to
      : pathname === item.to || pathname.startsWith(`${item.to}/`),
  }))
}

export function getDefaultRouteForRole(role: UserRole | string): string {
  switch (role) {
    case "sales":
      return "/my-store"
    case "stock":
      return "/stockouts"
    case "admin":
    default:
      return "/"
  }
}
