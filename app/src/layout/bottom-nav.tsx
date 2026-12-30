import { useEffect } from "react"
import { Link, useLocation } from "react-router-dom"
import { MenuIcon } from "lucide-react"
import { useSidebar } from "@/components/ui/sidebar.tsx"
import { useSidebarNavItems } from "@/hooks/useSidebar.ts"
import { cn } from "@/lib/utils"

// Most used first; everything else is behind "More"
const PRIORITY = [
  "/dashboard",
  "/my-store",
  "/sales",
  "/stockouts",
  "/good-ins",
  "/products",
  "/category",
  "/reports",
]
const itemClass =
  "flex min-h-15 min-w-0 flex-1 flex-col items-center gap-1 px-1 pt-2 pb-1 text-center text-[11px] leading-tight outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"

export function BottomNav() {
  const { toggleSidebar, setOpenMobile } = useSidebar()
  const { pathname } = useLocation()

  // The "More" menu would otherwise stay open over the page just picked
  useEffect(() => setOpenMobile(false), [pathname, setOpenMobile])

  const items = useSidebarNavItems()
  const rank = (to: string) => {
    const index = PRIORITY.indexOf(to)
    return index === -1 ? PRIORITY.length : index
  }
  // Four fit; modules without priorities keep the sidebar's order
  const primary = [...items]
    .sort((a, b) => rank(a.to) - rank(b.to))
    .slice(0, 4)

  return (
    <nav
      aria-label="Main"
      className="flex shrink-0 border-t border-border bg-sidebar pb-(--safe-bottom) md:hidden"
    >
      {primary.map(({ to, title, icon: Icon, isActive }) => (
        <Link
          key={to}
          to={to}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            itemClass,
            isActive ? "text-sidebar-primary" : "text-sidebar-foreground"
          )}
        >
          <Icon className="size-5" strokeWidth={1.5} />
          {title}
        </Link>
      ))}
      <button
        type="button"
        onClick={toggleSidebar}
        className={cn(itemClass, "text-sidebar-foreground")}
      >
        <MenuIcon className="size-5" strokeWidth={1.5} />
        More
      </button>
    </nav>
  )
}
