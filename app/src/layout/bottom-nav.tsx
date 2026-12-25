import { useEffect } from "react"
import { Link, useLocation } from "react-router-dom"
import { MenuIcon } from "lucide-react"
import { useSidebar } from "@/components/ui/sidebar.tsx"
import { useSidebarNavItems } from "@/hooks/useSidebar.ts"
import { cn } from "@/lib/utils"

// Most used first; everything else is behind "More"
const PRIORITY = [
  "/",
  "/my-store",
  "/sales",
  "/stockouts",
  "/good-ins",
  "/products",
  "/category",
  "/reports",
]
const itemClass =
  "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px]"

export function BottomNav() {
  const { toggleSidebar, setOpenMobile } = useSidebar()
  const { pathname } = useLocation()

  // The "More" menu would otherwise stay open over the page just picked
  useEffect(() => setOpenMobile(false), [pathname, setOpenMobile])

  const items = useSidebarNavItems()
  const primary = PRIORITY.flatMap(
    (to) => items.find((item) => item.to === to) ?? []
  ).slice(0, 4)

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
