import { useState } from "react"
import { Link } from "react-router-dom"
import {
  Check,
  KeyRound,
  Languages,
  LogOutIcon,
  MenuIcon,
  Moon,
  Sun,
  type LucideIcon,
} from "lucide-react"

import { useTheme } from "@/components/theme-provider.tsx"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet.tsx"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useLogout } from "@/hooks/use-logout.ts"
import { usePhoneNav } from "@/hooks/useSidebar.ts"
import { ChangePasswordDialog } from "@/layout/change-password-dialog.tsx"
import { cn } from "@/lib/utils"
import { language, LANGUAGES, setLanguage, t } from "@/lib/i18n"

const itemClass =
  "relative flex min-h-15 min-w-0 flex-1 flex-col items-center gap-1 px-1 pt-2.5 pb-1 text-center text-[11px] leading-tight outline-none transition-colors focus-visible:bg-sidebar-accent active:bg-sidebar-accent"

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

  const { primary, rest, title, modules } = usePhoneNav()
  const inMenu = menuOpen || rest.some((item) => item.isActive)
  const isDark = theme !== "light"
  const close = () => setMenuOpen(false)

  return (
    <nav
      aria-label={t("Main")}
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
            className={cn(
              "size-5 shrink-0",
              isActive && "text-sidebar-primary"
            )}
            strokeWidth={1.5}
          />
          <span className="line-clamp-2">{title}</span>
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
          className={cn("size-5 shrink-0", inMenu && "text-sidebar-primary")}
          strokeWidth={1.5}
        />
        {t("More")}
      </button>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[88svh] gap-0 overflow-y-auto rounded-t-2xl px-2 pt-2 pb-[calc(var(--safe-bottom)+0.5rem)] md:hidden"
        >
          <div className="px-3 pt-3 pb-4">
            <SheetTitle>{session?.name ?? t("Account")}</SheetTitle>
            <SheetDescription className="mt-0.5">
              {[companyName, context].filter(Boolean).join(" · ")}
            </SheetDescription>
          </div>
          <MenuSection
            title={modules.length > 0 ? title : undefined}
            links={rest}
            onPick={close}
          />
          <MenuSection
            title={t("Modules")}
            links={modules}
            onPick={close}
            twoColumns
          />
          <ul className="border-t border-border pt-2">
            <li>
              <button
                type="button"
                className={menuItemClass}
                onClick={() => setTheme(isDark ? "light" : "dark")}
              >
                {isDark ? (
                  <Sun strokeWidth={1.5} />
                ) : (
                  <Moon strokeWidth={1.5} />
                )}
                {isDark ? t("Light theme") : t("Dark theme")}
              </button>
            </li>
            <li className="px-3 pt-3 pb-2">
              <LanguageChoice />
            </li>
            <li>
              <button
                type="button"
                className={menuItemClass}
                onClick={() => {
                  close()
                  setPasswordOpen(true)
                }}
              >
                <KeyRound strokeWidth={1.5} />
                {t("Change password")}
              </button>
            </li>
            <li>
              <button type="button" className={menuItemClass} onClick={logout}>
                <LogOutIcon strokeWidth={1.5} />
                {t("Log out")}
              </button>
            </li>
          </ul>
        </SheetContent>
      </Sheet>
      <ChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
      />
    </nav>
  )
}

function MenuSection({
  title,
  links,
  onPick,
  twoColumns,
}: {
  title?: string
  twoColumns?: boolean
  links: {
    to: string
    title: string
    icon: LucideIcon
    isActive: boolean
    color?: string
  }[]
  onPick: () => void
}) {
  if (links.length === 0) return null
  return (
    <section className="border-t border-border py-2">
      {title ? (
        <h3 className="px-3 pt-1 pb-1.5 font-sans text-[13px] text-muted-foreground">
          {title}
        </h3>
      ) : null}
      <ul className={cn(twoColumns && "grid grid-cols-2")}>
        {links.map(({ to, title, icon: Icon, isActive, color }) => (
          <li key={to}>
            <Link
              to={to}
              onClick={onPick}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                menuItemClass,
                isActive && "bg-muted [&_svg]:text-brand"
              )}
            >
              <Icon strokeWidth={1.5} style={color ? { color } : undefined} />
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The stitch that marks "now" elsewhere marks where you are here */
function ActiveMark() {
  return <span aria-hidden className="absolute top-0 stitch w-[26px]" />
}

/** Switching reloads the app, so every text changes at once */
function LanguageChoice() {
  return (
    <div role="group" aria-label={t("Language")}>
      <p className="flex items-center gap-3 text-[15px] [&_svg]:size-5 [&_svg]:text-muted-foreground">
        <Languages strokeWidth={1.5} />
        {t("Language")}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {LANGUAGES.map(({ code, name }) => {
          const selected = code === language
          return (
            <button
              key={code}
              type="button"
              lang={code}
              aria-pressed={selected}
              onClick={() => setLanguage(code)}
              className={cn(
                "flex h-12 items-center justify-between gap-2 rounded-(--radius-control) border px-4 text-[15px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-brand bg-brand/10"
                  : "border-transparent bg-muted text-muted-foreground active:bg-muted/60"
              )}
            >
              {name}
              {selected ? (
                <Check className="size-[18px] text-brand" strokeWidth={2} />
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
