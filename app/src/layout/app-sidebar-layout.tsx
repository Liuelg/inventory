import { useState, type ReactNode } from "react"
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar.tsx"
import { BottomNav } from "@/layout/bottom-nav.tsx"
import { ChangePasswordDialog } from "@/layout/change-password-dialog.tsx"
import { useLogout } from "@/hooks/use-logout.ts"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useSidebarNavItems } from "@/hooks/useSidebar.ts"
import { useStore } from "@/features/stores/hooks"
import { APP_NAME, IS_DEMO } from "@/lib/demo.ts"
import { ArrowLeft, KeyRound, LogOutIcon, UserIcon } from "lucide-react"
import { t } from "@/lib/i18n"

export type AppSidebarLayoutProps = {
  children?: ReactNode
}

function SidebarLogo({ name, context }: { name: string; context?: string }) {
  const { state } = useSidebar()
  const initial = name.trim().charAt(0).toUpperCase()
  return (
    <>
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-medium text-brand-foreground"
      >
        {initial}
      </span>
      {state === "collapsed" ? null : (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[15px] font-medium text-sidebar-accent-foreground">
            {name}
          </span>
          {context ? (
            <span className="truncate text-xs text-sidebar-foreground">
              {context}
            </span>
          ) : null}
        </span>
      )}
    </>
  )
}

function UserMenu() {
  const { data: session } = useAuthSession()
  const logout = useLogout()
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 px-2 text-subtle-foreground max-md:hidden"
            aria-label={t("Account menu")}
          >
            <UserIcon className="size-4" strokeWidth={1.5} />
            <span className="hidden max-w-48 truncate font-normal sm:inline">
              {session?.name ?? session?.email ?? t("Account")}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          <DropdownMenuLabel className="font-normal">
            <span className="block text-sm text-foreground">
              {session?.name ?? t("Account")}
            </span>
            {session?.email ? (
              <span className="block truncate text-xs text-muted-foreground">
                {session.email}
              </span>
            ) : null}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setChangePasswordOpen(true)}>
            <KeyRound className="size-4" strokeWidth={1.5} />
            {t("Change password")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={logout}>
            <LogOutIcon className="size-4" strokeWidth={1.5} />
            {t("Log out")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ChangePasswordDialog
        open={changePasswordOpen}
        onOpenChange={setChangePasswordOpen}
      />
    </>
  )
}

/** Where you are, for phones. Pages below a section get a way back. */
function MobileTitle({ context }: { context?: string }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const current = useSidebarNavItems().find((item) => item.isActive)
  const isNested = current && current.to !== pathname && current.to !== "/"

  return (
    <div className="flex min-w-0 items-center gap-1 md:hidden">
      {isNested ? (
        <button
          type="button"
          aria-label={t("Back to {0}", current.title)}
          onClick={() => navigate(current.to)}
          className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-muted"
        >
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </button>
      ) : null}
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-lg leading-6 font-medium">
          {current?.title ?? APP_NAME}
        </span>
        {context ? (
          <span className="truncate text-xs text-muted-foreground">
            {context}
          </span>
        ) : null}
      </span>
    </div>
  )
}

const ROLE_CONTEXT: Record<string, string> = {
  admin: t("Admin"),
  stock: t("Stockroom"),
}

export function AppSidebarLayout({ children }: AppSidebarLayoutProps) {
  const { pathname } = useLocation()
  const { data: session } = useAuthSession()
  const { data: userStore } = useStore(session?.store || "")
  const navItems = useSidebarNavItems()
  const companyName = session?.company?.name ?? APP_NAME

  const context =
    session?.role === "sales"
      ? userStore?.name
      : session?.role
        ? ROLE_CONTEXT[session.role]
        : undefined

  return (
    <SidebarProvider className="h-svh overflow-hidden bg-sidebar pt-(--safe-top) md:p-2">
      <Sidebar
        collapsible="icon"
        className="left-2 h-svh overflow-hidden border-0 bg-sidebar"
      >
        <SidebarHeader className="px-2 pt-[calc(var(--safe-top)+0.75rem)] pb-4">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                size="lg"
                tooltip={companyName}
                className="gap-3 hover:bg-transparent"
              >
                <Link to="/">
                  <SidebarLogo name={companyName} context={context} />
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup className="py-0">
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {navItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={item.isActive}
                        tooltip={item.tooltip}
                        className="h-8 gap-2.5 font-normal transition-colors data-active:font-normal data-active:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] [&_svg]:text-sidebar-foreground/80 data-active:[&_svg]:text-sidebar-primary"
                      >
                        <Link to={item.to}>
                          <Icon strokeWidth={1.5} />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset className="min-h-0 min-w-0 overflow-hidden bg-background md:rounded-xl md:ring-1 md:ring-border">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 md:h-12">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger className="hidden text-muted-foreground md:inline-flex" />
            <MobileTitle
              context={
                session?.role === "sales" && context ? context : companyName
              }
            />
            {IS_DEMO ? (
              <span className="truncate text-xs text-muted-foreground">
                Demo · sample data, resets daily
              </span>
            ) : null}
          </div>
          <UserMenu />
        </header>
        <div
          key={pathname}
          className="app-content flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain"
        >
          <div className="mx-auto w-full max-w-[1440px] px-4 py-4 max-md:has-[.phone-fill]:flex max-md:has-[.phone-fill]:min-h-0 max-md:has-[.phone-fill]:flex-1 max-md:has-[.phone-fill]:flex-col max-md:has-[[data-fab]]:pb-24 md:px-6 md:py-6 md:has-[.page-fill]:flex md:has-[.page-fill]:min-h-0 md:has-[.page-fill]:flex-1 md:has-[.page-fill]:flex-col lg:px-8">
            {children ?? <Outlet />}
          </div>
        </div>
        <BottomNav context={context} companyName={companyName} />
      </SidebarInset>
    </SidebarProvider>
  )
}
