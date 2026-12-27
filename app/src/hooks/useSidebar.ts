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
import { t } from "@/lib/i18n"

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
    title: t("My store"),
    to: "/my-store",
    icon: Store,
    tooltip: t("My store"),
    end: true,
    roles: ["sales"],
  },
  {
    title: t("Home"),
    to: "/",
    icon: HomeIcon,
    tooltip: t("Home"),
    end: true,
    roles: ["admin"],
  },
  {
    title: t("Accounts"),
    to: "/accounts",
    icon: Users,
    tooltip: t("Accounts"),
    roles: ["admin"],
  },
  {
    title: t("Categories"),
    to: "/category",
    icon: ListIcon,
    tooltip: t("Categories"),
    roles: ["admin", "stock"],
  },
  {
    title: t("Products"),
    to: "/products",
    icon: Package,
    tooltip: t("Products"),
    roles: ["admin", "stock"],
  },
  {
    title: t("Stores"),
    to: "/stores",
    icon: Building2,
    tooltip: t("Stores"),
    roles: ["admin"],
  },
  {
    title: t("Sales"),
    to: "/sales",
    icon: ShoppingCart,
    tooltip: t("Sales"),
    roles: ["admin", "sales"],
  },
  {
    title: t("Tax invoices"),
    to: "/tax-invoices",
    icon: ReceiptText,
    tooltip: t("Tax invoices"),
    roles: ["admin", "sales"],
  },
  {
    title: t("Stock in"),
    to: "/good-ins",
    icon: Truck,
    tooltip: t("Stock in"),
    roles: ["admin", "sales"],
  },
  {
    title: t("Stockouts"),
    to: "/stockouts",
    icon: ArrowUpFromLine,
    tooltip: t("Stockouts"),
    roles: ["admin", "stock"],
  },
  {
    title: t("Reports"),
    to: "/reports",
    icon: BarChart3,
    tooltip: t("Reports"),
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
