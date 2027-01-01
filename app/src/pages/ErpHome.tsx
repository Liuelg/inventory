import type { CSSProperties } from "react"
import { Link } from "react-router-dom"

import { Skeleton } from "@/components/ui/skeleton"
import { useAccounts } from "@/features/accounts/hooks"
import { useFinanceSummary } from "@/features/finance/hooks"
import { thisMonth } from "@/features/finance/range"
import { useEmployees } from "@/features/hr/hooks"
import { usePayrollRuns } from "@/features/payroll/hooks"
import { useAuthSession } from "@/hooks/use-auth-session"
import { useCurrentModule } from "@/hooks/useSidebar"
import { APP_NAME } from "@/lib/demo"
import { formatPeriod, money } from "@/lib/erp-format"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"

type Fact = {
  label: string
  value?: string
  loading?: boolean
  isText?: boolean
}

const RUN_FACT = {
  draft: t("Payroll in draft"),
  approved: t("Payroll to be paid"),
  paid: t("Last payroll paid"),
}

/** One live figure for each module; a module without one shows none. */
function useModuleFacts(role?: string): Record<string, Fact | undefined> {
  const seesFinance = role === "admin" || role === "finance"
  const accounts = useAccounts(role === "admin")
  const employees = useEmployees()
  const runs = usePayrollRuns()
  const summary = useFinanceSummary(thisMonth(), seesFinance)
  const totals = summary.data?.totals
  const latest = runs.data?.[0]

  return {
    inventory: {
      label: t("Sales this month, birr"),
      value: totals && money(totals.sales),
      loading: summary.isLoading,
    },
    hr: {
      label: t("Working here"),
      value: employees.data
        ? String(employees.data.filter((e) => e.status === "active").length)
        : undefined,
      loading: employees.isLoading,
    },
    payroll: {
      label: latest ? RUN_FACT[latest.status] : "",
      value: latest && formatPeriod(latest.period),
      isText: true,
      loading: runs.isLoading,
    },
    finance: {
      label: t("Net this month, birr"),
      value: totals && money(totals.net),
      loading: summary.isLoading,
    },
    administration: {
      label: t("Can sign in"),
      value:
        accounts.data &&
        String(accounts.data.filter((a) => a.is_active !== false).length),
      loading: accounts.isLoading,
    },
  }
}

export function ErpHome() {
  const { data: session } = useAuthSession()
  const { modules } = useCurrentModule()
  const facts = useModuleFacts(session?.role)

  return (
    <div className="page-grid gap-y-6">
      <h1 className="text-[28px] leading-tight font-medium text-balance">
        {session?.company?.name ?? APP_NAME}
      </h1>
      <ul className="stagger page-row gap-y-4">
        {modules.map(({ id, title, icon: Icon, color, items }) => {
          const fact = facts[id]
          return (
            <li
              key={id}
              data-morph-page={items.map((page) => page.to).join(" ")}
              style={{ "--module": color } as CSSProperties}
              className="relative isolate flex min-w-0 flex-col justify-center rounded-xl bg-[color-mix(in_oklab,var(--module)_8%,var(--card))] p-5 transition-[background-color,scale] duration-150 hover:bg-[color-mix(in_oklab,var(--module)_13%,var(--card))] @4xl:col-span-6 @4xl:last:odd:col-span-12"
            >
              <span
                aria-hidden
                className="absolute inset-0 -z-10 overflow-clip rounded-xl"
              >
                <Icon
                  className="parallax-card absolute -right-5 -bottom-9 size-40 text-(--module) opacity-[0.09]"
                  strokeWidth={0.75}
                />
              </span>
              <div className="flex flex-col items-start justify-between gap-x-6 gap-y-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 gap-3.5">
                  <Icon
                    aria-hidden
                    className="mt-0.5 size-6 shrink-0 text-(--module)"
                    strokeWidth={1.5}
                  />
                  <div className="min-w-0">
                    <h2 className="text-lg leading-snug font-medium">
                      {/* Covers the card, so all of it opens the module */}
                      <Link
                        to={items[0].to}
                        className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
                      >
                        {title}
                      </Link>
                    </h2>
                  </div>
                </div>
                {fact?.loading ? (
                  <Skeleton className="h-11 w-32" />
                ) : fact?.value ? (
                  <dl className="flex shrink-0 flex-col-reverse pl-9.5 sm:pl-0 sm:text-right">
                    <dt className="text-xs text-subtle-foreground">
                      {fact.label}
                    </dt>
                    <dd
                      className={cn(
                        "text-lg leading-snug font-medium",
                        !fact.isText && "font-sans tabular-nums"
                      )}
                    >
                      {fact.value}
                    </dd>
                  </dl>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
