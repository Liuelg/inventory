import { plural } from "@/lib/format"
import { FIGURE, PANEL } from "@/components/erp"
import { money } from "@/lib/erp-format"
import { cn } from "@/lib/utils"
import type { PayrollSettings, PayTotals } from "../types"
import { t } from "@/lib/i18n"

/** Where the company's money goes. The parts add up to its whole cost. */
export function PaySplit({
  title,
  totals,
  settings,
}: {
  title?: React.ReactNode
  totals: PayTotals
  settings?: PayrollSettings
}) {
  const parts = [
    {
      label: t("Net pay"),
      amount: totals.net,
      note: t("To {0}", plural(totals.employees, "employee")),
      color: "bg-brand",
    },
    {
      label: t("Income tax"),
      amount: totals.tax,
      note: t("To the tax office"),
      color: "bg-[color-mix(in_oklab,var(--brand)_68%,var(--card))]",
    },
    {
      label: t("Pension"),
      amount: totals.employeePension + totals.employerPension,
      note: settings
        ? t(
            "{0}% employee, {1}% company",
            settings.employeePension,
            settings.employerPension
          )
        : t("Employee and company"),
      color: "bg-[color-mix(in_oklab,var(--brand)_44%,var(--card))]",
    },
    {
      label: t("Advances and deductions"),
      amount: totals.advance + totals.otherDeduction,
      note: t("Kept from pay"),
      color: "bg-muted-foreground",
    },
  ].filter((part) => part.amount > 0)

  return (
    <section className={cn(PANEL, "page-row p-5")}>
      <div className="page-row items-end gap-y-3">
        <h2 className="text-base font-medium @md:col-span-6">
          {title ?? t("Where it goes")}
        </h2>
        <dl className="@md:col-span-6 @md:text-right">
          <dt className="text-sm text-subtle-foreground">
            {t("Cost to the company, birr")}
          </dt>
          <dd className={FIGURE}>{money(totals.cost)}</dd>
        </dl>
      </div>
      <div aria-hidden className="bar-grow mt-4 flex h-3 gap-0.5">
        {parts.map(({ label, amount, color }) => (
          <span
            key={label}
            className={cn("min-w-1 rounded-[2px]", color)}
            style={{ flex: `${amount} 0 0` }}
          />
        ))}
      </div>
      <dl className="page-row mt-4 gap-y-4">
        {parts.map(({ label, amount, note, color }) => (
          <div key={label} className="@md:col-span-6 @4xl:col-span-3">
            <dt className="flex items-center gap-2 text-sm text-subtle-foreground">
              <span
                aria-hidden
                className={cn("size-2.5 shrink-0 rounded-[2px]", color)}
              />
              {label}
            </dt>
            <dd className="mt-1 font-sans text-lg leading-tight font-medium tabular-nums">
              {money(amount)}
            </dd>
            <dd className="mt-0.5 text-xs text-muted-foreground">{note}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
