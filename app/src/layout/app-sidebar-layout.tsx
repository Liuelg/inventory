import { useState, type ReactNode } from "react"
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom"

import { ThemeSwitch } from "@/components/ThemeSwitch.tsx"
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
  SidebarGroupLabel,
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
import { Breadcrumbs } from "@/layout/breadcrumbs.tsx"
import { PageTransition } from "@/layout/page-transition.tsx"
import { SiteSearch } from "@/layout/site-search.tsx"
import { ChangePasswordDialog } from "@/layout/change-password-dialog.tsx"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useLogout } from "@/hooks/use-logout.ts"
import {
  isPathIn,
  useCurrentModule,
  useSidebarNavItems,
} from "@/hooks/useSidebar.ts"
import { useStore } from "@/features/stores/hooks"
import { APP_NAME, IS_DEMO } from "@/lib/demo.ts"
import { ArrowLeft, KeyRound, LogOutIcon, UserIcon } from "lucide-react"
import { t } from "@/lib/i18n"

export type AppSidebarLayoutProps = {
  children?: ReactNode
}

// By company code. A company without an icon gets its first letter instead
const COMPANY_ICONS: Record<string, string> = {
  // Only the leaf: the lettering in the full logo is unreadable this small
  SINA: "/sina.svg#svgView(viewBox(100,-8,247,247))",
}

function SidebarLogo({
  name,
  code,
  context,
}: {
  name: string
  code?: string
  context?: string
}) {
  const { state } = useSidebar()
  const initial = name.trim().charAt(0).toUpperCase()
  const icon = code ? COMPANY_ICONS[code] : undefined
  return (
    <>
      {icon ? (
        <img
          src={icon}
          alt=""
          className="size-8 shrink-0 rounded-lg bg-white ring-1 ring-border"
        />
      ) : (
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-medium text-brand-foreground"
        >
          {initial}
        </span>
      )}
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
  const { current } = useCurrentModule()
  const page = current?.items.find(({ to }) => isPathIn(pathname, to))
  const isHome = !page || page.to === "/dashboard"
  const isNested = page && page.to !== pathname

  return (
    <div className="flex min-w-0 items-center gap-1 md:hidden">
      {isNested ? (
        <button
          type="button"
          aria-label={t("Back to {0}", page.title)}
          onClick={() => navigate(page.to)}
          className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-muted"
        >
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </button>
      ) : null}
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-heading text-lg leading-6 font-medium">
          {isHome ? t("Home") : page.title}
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
  hr: "HR",
  finance: t("Finance"),
}

export function AppSidebarLayout({ children }: AppSidebarLayoutProps) {
  const { data: session } = useAuthSession()
  const { data: userStore } = useStore(session?.store || "")
  const allNavItems = useSidebarNavItems()
  // Inside a module, the way back to all of them stands above its own pages
  const backToModules = allNavItems.find((item) => item.to === "/")
  const navItems = allNavItems.filter((item) => item !== backToModules)
  const { modules, current: currentModule } = useCurrentModule()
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
                  <SidebarLogo
                    name={companyName}
                    code={session?.company?.code}
                    context={context}
                  />
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          {backToModules ? (
            <SidebarGroup className="py-0">
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    tooltip={backToModules.tooltip}
                    className="h-8 gap-2.5 font-normal [&_svg]:text-sidebar-foreground/80"
                  >
                    <Link to={backToModules.to}>
                      <backToModules.icon strokeWidth={1.5} />
                      <span>{backToModules.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          ) : null}
          <SidebarGroup
            key={backToModules ? currentModule?.id : "home"}
            className="py-0"
          >
            {currentModule && modules.length > 1 ? (
              <SidebarGroupLabel className="font-normal">
                {currentModule.title}
              </SidebarGroupLabel>
            ) : null}
            <SidebarGroupContent>
              <SidebarMenu className="stagger gap-0.5 [--enter-x:-8px] [--enter-y:0px]">
                {navItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={item.isActive}
                        tooltip={item.tooltip}
                        className="h-8 gap-2.5 font-normal transition-colors data-active:font-normal [&_svg]:text-sidebar-foreground/80 data-active:[&_svg]:text-sidebar-primary"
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
      <SidebarInset className="parallax-scope min-h-0 min-w-0 overflow-hidden bg-background md:rounded-xl md:ring-1 md:ring-border">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 md:h-12">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger className="hidden text-muted-foreground md:inline-flex" />
            <MobileTitle
              context={
                session?.role === "sales" && context ? context : companyName
              }
            />
            <Breadcrumbs />
            {IS_DEMO ? (
              <span className="truncate text-xs text-muted-foreground max-md:shrink-[9]">
                {t("Demo · sample data, resets daily")}
              </span>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <SiteSearch />
            <ThemeSwitch className="mx-1.5 max-md:hidden" />
            <UserMenu />
          </div>
        </header>
        {currentModule ? (
          // Behind the page, and slower than it when scrolling
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-12 bottom-0 overflow-clip"
          >
            <currentModule.icon
              className="parallax-back absolute -top-6 -right-10 size-64 opacity-[0.07] md:size-104"
              style={{ color: currentModule.color }}
              strokeWidth={0.75}
            />
          </div>
        ) : null}
        <PageTransition>{children ?? <Outlet />}</PageTransition>
        <BottomNav context={context} companyName={companyName} />
      </SidebarInset>
    </SidebarProvider>
  )
}
