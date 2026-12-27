import { useState } from "react"
import { Link } from "react-router-dom"
import { KeyRound, LogOutIcon, MenuIcon, Moon, Sun } from "lucide-react"

import { useTheme } from "@/components/theme-provider.tsx"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet.tsx"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useLogout } from "@/hooks/use-logout.ts"
import { useSidebarNavItems } from "@/hooks/useSidebar.ts"
import { ChangePasswordDialog } from "@/layout/change-password-dialog.tsx"
import { cn } from "@/lib/utils"

// Most used first; everything else is behind "More"
const PRIORITY = [
  "/",
  "/my-store",
  "/sales",
  "/stockouts",
  "/products",
  "/good-ins",
  "/reports",
  "/category",
]

const itemClass =
  "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] outline-none transition-colors focus-visible:bg-sidebar-accent active:bg-sidebar-accent"

const menuItemClass =
  "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-[15px] outline-none transition-colors focus-visible:bg-muted active:bg-muted [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"

export function BottomNav({
  companyName,
  context,
}: {
  companyName: string
  context?: string
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const { data: session } = useAuthSession()
  const { theme, setTheme } = useTheme()
  const logout = useLogout()

  const items = useSidebarNavItems()
  const primary = PRIORITY.flatMap(
    (to) => items.find((item) => item.to === to) ?? []
  ).slice(0, 4)
  const rest = items.filter((item) => !primary.includes(item))
  const inMenu = menuOpen || rest.some((item) => item.isActive)
  const isDark = theme !== "light"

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
            isActive
              ? "text-sidebar-accent-foreground"
              : "text-sidebar-foreground"
          )}
        >
          {isActive ? <ActiveMark /> : null}
          <Icon
            className={cn("size-5", isActive && "text-sidebar-primary")}
            strokeWidth={1.5}
          />
          {title}
        </Link>
      ))}
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setMenuOpen(true)}
        className={cn(
          itemClass,
          inMenu ? "text-sidebar-accent-foreground" : "text-sidebar-foreground"
        )}
      >
        {inMenu ? <ActiveMark /> : null}
        <MenuIcon
          className={cn("size-5", inMenu && "text-sidebar-primary")}
          strokeWidth={1.5}
        />
        More
      </button>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[88svh] gap-0 overflow-y-auto rounded-t-2xl px-2 pt-2 pb-[calc(var(--safe-bottom)+0.5rem)] md:hidden"
        >
          <div className="px-3 pt-3 pb-4">
            <SheetTitle>{session?.name ?? "Account"}</SheetTitle>
            <SheetDescription className="mt-0.5">
              {[companyName, context].filter(Boolean).join(" · ")}
            </SheetDescription>
          </div>
          {rest.length > 0 ? (
            <ul className="border-t border-border py-2">
              {rest.map(({ to, title, icon: Icon, isActive }) => (
                <li key={to}>
                  <Link
                    to={to}
                    onClick={() => setMenuOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      menuItemClass,
                      isActive && "bg-muted [&_svg]:text-brand"
                    )}
                  >
                    <Icon strokeWidth={1.5} />
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <ul className="border-t border-border pt-2">
            <li>
              <button
                type="button"
                className={menuItemClass}
                onClick={() => setTheme(isDark ? "light" : "dark")}
              >
                {isDark ? <Sun strokeWidth={1.5} /> : <Moon strokeWidth={1.5} />}
                {isDark ? "Light theme" : "Dark theme"}
              </button>
            </li>
            <li>
              <button
                type="button"
                className={menuItemClass}
                onClick={() => {
                  setMenuOpen(false)
                  setPasswordOpen(true)
                }}
              >
                <KeyRound strokeWidth={1.5} />
                Change password
              </button>
            </li>
            <li>
              <button type="button" className={menuItemClass} onClick={logout}>
                <LogOutIcon strokeWidth={1.5} />
                Log out
              </button>
            </li>
          </ul>
        </SheetContent>
      </Sheet>
      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} />
    </nav>
  )
}

/** The saddle stitch that marks "now" elsewhere marks where you are here */
function ActiveMark() {
  return <span aria-hidden className="stitch absolute top-0 w-[26px]" />
}
