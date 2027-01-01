import { useEffect, useId, useState, type KeyboardEvent } from "react"
import {
  Building2,
  Package,
  ScrollText,
  Search,
  UserRound,
  type LucideIcon,
} from "lucide-react"
import { useLocation, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useEInvoicingStatus } from "@/features/einvoices/hooks"
import { useEmployees } from "@/features/hr/hooks"
import { usePayrollRuns } from "@/features/payroll/hooks"
import { useProducts } from "@/features/products/hooks"
import { useStores } from "@/features/stores/hooks"
import { useCurrentModule } from "@/hooks/useSidebar"
import { formatPeriod } from "@/lib/erp-format"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"

type Result = {
  label: string
  note: string
  icon: LucideIcon
  to: string
  /** What the page there starts with, see useViewState */
  view?: Record<string, string>
  /** Also found by this */
  text?: string
}

const MAX_RESULTS = 8

/** Everything this person may open: the pages, and what is in them. */
function useResults(query: string): { results: Result[]; isLoading: boolean } {
  const { pathname } = useLocation()
  const { modules } = useCurrentModule()
  const pages = modules.flatMap((module) =>
    module.items.map((item) => ({ ...item, module: module.title }))
  )
  const opens = (path: string) => pages.some((page) => page.to === path)

  const { data: einvoicing } = useEInvoicingStatus(opens("/tax-invoices"))
  const employees = useEmployees(opens("/hr/employees"))
  const runs = usePayrollRuns(opens("/payroll/runs"))
  const stores = useStores(opens("/stores"))
  // The products page itself has this search already
  const products = useProducts(opens("/products") && pathname !== "/products")

  const all: Result[] = [
    ...pages
      .filter(
        ({ to }) =>
          to !== "/tax-invoices" ||
          einvoicing?.enabled ||
          einvoicing?.myStoreEnabled
      )
      .map(({ title, to, icon, module }) => ({
        label: title,
        note: module,
        icon,
        to,
      })),
    ...(employees.data ?? []).map((e) => ({
      label: e.name,
      note:
        e.status === "left"
          ? t("Left the company")
          : e.position || t("Employee"),
      icon: UserRound,
      to: `/hr/employees/${e._id}`,
      text: [e.employeeNo, e.phone, e.position].join(" "),
    })),
    ...(stores.data ?? []).map((s) => ({
      label: s.name,
      note: t("Store"),
      icon: Building2,
      to: `/stores/${s._id}`,
    })),
    ...(pathname === "/products" ? [] : (products.data ?? [])).map((p) => ({
      label: p.name,
      note: t("Product"),
      icon: Package,
      to: "/products",
      view: { name: p.name },
      text: p.code,
    })),
    ...(runs.data ?? []).map((r) => ({
      label: formatPeriod(r.period),
      note: t("Payroll"),
      icon: ScrollText,
      to: `/payroll/runs/${r._id}`,
    })),
  ]

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = words.length
    ? all
        .filter(({ label, text }) => {
          const haystack = `${label} ${text ?? ""}`.toLowerCase()
          return words.every((word) => haystack.includes(word))
        })
        // What starts with it before what only contains it
        .sort(
          (a, b) =>
            Number(b.label.toLowerCase().startsWith(words[0])) -
            Number(a.label.toLowerCase().startsWith(words[0]))
        )
    : all.filter(({ to }) => opens(to) && to !== pathname)
  return {
    results: results.slice(0, MAX_RESULTS),
    isLoading: [employees, runs, stores, products].some((q) => q.isLoading),
  }
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const id = useId()
  const navigate = useNavigate()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const { results, isLoading } = useResults(query)
  // Fewer results may be left once the data is there
  const current = Math.min(active, Math.max(results.length - 1, 0))

  function open(result?: Result) {
    if (!result) return
    onClose()
    navigate(result.to, result.view ? { state: { view: result.view } } : {})
  }

  function onKeyDown(e: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (step && results.length) {
      e.preventDefault()
      setActive((current + step + results.length) % results.length)
    } else if (e.key === "Enter") {
      e.preventDefault()
      open(results[current])
    }
  }

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        showCloseButton={false}
        // Typing is what this is for, so here the keyboard may open
        onOpenAutoFocus={() => {}}
        aria-describedby={undefined}
        className="top-[12svh] translate-y-0 gap-0 overflow-hidden p-0 max-sm:top-(--safe-top) max-sm:bottom-auto max-sm:rounded-none max-sm:pb-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">{t("Search")}</DialogTitle>
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground"
            strokeWidth={1.5}
          />
          <input
            autoFocus
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={
              results.length ? `${id}-${current}` : undefined
            }
            aria-label={t("Search the website")}
            placeholder={t("Search pages, people, products…")}
            autoComplete="off"
            className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={t("Results")}
          className="max-h-[60svh] overflow-y-auto p-1.5"
        >
          {results.map(({ icon: Icon, ...result }, index) => (
            <li
              key={`${result.note}-${result.to}-${result.label}-${index}`}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === current}
              onPointerMove={() => setActive(index)}
              onClick={() => open({ icon: Icon, ...result })}
              className={cn(
                "flex h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5",
                index === current && "bg-foreground/10"
              )}
            >
              <Icon
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground"
                strokeWidth={1.5}
              />
              <span className="min-w-0 flex-1 truncate">{result.label}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {result.note}
              </span>
            </li>
          ))}
        </ul>
        {results.length === 0 ? (
          <p role="status" className="px-4 pt-2 pb-6 text-center">
            {isLoading
              ? t("Searching…")
              : t("Nothing matches “{0}”", query.trim())}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

/** The search in the top bar, also opened with Ctrl K. */
export function SiteSearch() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      // Not on top of a form somebody is filling in
      if (!document.querySelector("[role=dialog], [role=alertdialog]")) {
        setOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        aria-label={t("Search")}
        aria-keyshortcuts="Control+K"
        className="gap-2 px-2 font-normal text-subtle-foreground"
        onClick={() => setOpen(true)}
      >
        <Search strokeWidth={1.5} />
        <span className="hidden md:inline">{t("Search")}</span>
      </Button>
      {open ? <SearchDialog onClose={() => setOpen(false)} /> : null}
    </>
  )
}
