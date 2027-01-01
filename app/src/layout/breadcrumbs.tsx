import { Fragment } from "react"
import { ChevronRight } from "lucide-react"
import { Link, useLocation } from "react-router-dom"
import { useCurrentModule } from "@/hooks/useSidebar"
import { usePageName } from "@/lib/page-name"
import { t } from "@/lib/i18n"

type Crumb = { label: string; to?: string }

/** Where this page is, with a way back to everything above it. */
export function Breadcrumbs() {
  const { pathname } = useLocation()
  const { modules, current } = useCurrentModule()
  const name = usePageName()
  const page = current?.items.find(
    ({ to }) => pathname === to || pathname.startsWith(`${to}/`)
  )
  if (!current || !page) return null

  const crumbs: Crumb[] = [{ label: current.title, to: current.items[0].to }]
  if (modules.length > 1) crumbs.unshift({ label: t("All modules"), to: "/" })
  if (page.title !== current.title) {
    crumbs.push({ label: page.title, to: page.to })
  }
  if (pathname !== page.to) crumbs.push({ label: name ?? "…" })

  return (
    <nav aria-label={t("Breadcrumbs")} className="hidden min-w-0 md:block">
      <ol className="flex min-w-0 items-center gap-1 text-sm text-muted-foreground">
        {crumbs.map(({ label, to }, index) => {
          const isLast = index === crumbs.length - 1
          return (
            <Fragment key={index}>
              {index > 0 ? (
                <li aria-hidden className="shrink-0">
                  <ChevronRight className="size-3.5" strokeWidth={1.5} />
                </li>
              ) : null}
              <li className={isLast ? "min-w-0 truncate" : "shrink-0"}>
                {isLast || !to || to === pathname ? (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className={isLast ? "text-foreground" : undefined}
                  >
                    {label}
                  </span>
                ) : (
                  <Link
                    to={to}
                    className="rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {label}
                  </Link>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
