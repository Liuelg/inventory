import { useState, type ReactNode } from "react"
import { Link, Outlet, useNavigate } from "react-router-dom"

import { ThemeSwitch } from "@/components/ThemeSwitch.tsx"
import { Button } from "@/components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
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
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useCurrentModule, useSidebarNavItems } from "@/hooks/useSidebar.ts"
import { useStore } from "@/features/stores/hooks"
import { changePassword, clearAuthSession } from "@/lib/auth.ts"
import { APP_NAME, IS_DEMO } from "@/lib/demo.ts"
import { isNative } from "@/lib/native.ts"
import { queryClient } from "@/lib/query-client.ts"
import { KeyRound, LogOutIcon, UserIcon } from "lucide-react"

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

function ChangePasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters")
      return
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    setIsPending(true)
    changePassword({ currentPassword, newPassword })
      .then(() => {
        setSuccess("Password changed")
        setCurrentPassword("")
        setNewPassword("")
        setConfirmPassword("")
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsPending(false))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change password</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          {success ? (
            <p className="text-sm text-positive" role="status">
              {success}
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="current-password">Current password</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirm-new-password">Confirm new password</Label>
            <Input
              id="confirm-new-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" pending={isPending}>
              {isPending ? "Saving…" : "Change password"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function UserMenu() {
  const { data: session } = useAuthSession()
  const navigate = useNavigate()
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)

  const handleLogout = () => {
    clearAuthSession()
    queryClient.setQueryData(["auth", "session"], null)
    navigate("/login", { replace: true })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 px-2 text-subtle-foreground"
            aria-label="Account menu"
          >
            <UserIcon className="size-4" strokeWidth={1.5} />
            <span className="hidden max-w-48 truncate font-normal sm:inline">
              {session?.name ?? session?.email ?? "Account"}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          <DropdownMenuLabel className="font-normal">
            <span className="block text-sm text-foreground">
              {session?.name ?? "Account"}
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
            Change password
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleLogout}>
            <LogOutIcon className="size-4" strokeWidth={1.5} />
            Log out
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

const ROLE_CONTEXT: Record<string, string> = {
  admin: "Admin",
  stock: "Stockroom",
  hr: "HR",
  finance: "Finance",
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
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger className="hidden text-muted-foreground md:inline-flex" />
            <span className="truncate text-sm font-medium md:hidden">
              {context ?? companyName}
            </span>
            <Breadcrumbs />
            {IS_DEMO ? (
              <span className="truncate text-xs text-muted-foreground">
                Demo · sample data, resets daily
              </span>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <SiteSearch />
            {isNative ? null : <ThemeSwitch className="mx-1.5" />}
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
        <BottomNav />
      </SidebarInset>
    </SidebarProvider>
  )
}
