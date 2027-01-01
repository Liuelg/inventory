import { Check } from "lucide-react"
import { formatDay } from "@/lib/erp-format"
import { cn } from "@/lib/utils"
import type { PayrollRunSummary, RunStatus } from "../types"
import { t } from "@/lib/i18n"

const ORDER: RunStatus[] = ["draft", "approved", "paid"]

/** How far a payroll has come: draft, approved, paid. */
export function RunSteps({ run }: { run: PayrollRunSummary }) {
  const reached = ORDER.indexOf(run.status)
  const steps = [
    { label: t("Draft"), note: run.createdBy && t("By {0}", run.createdBy) },
    {
      label: t("Approved"),
      note: run.approvedBy && t("By {0}", run.approvedBy),
    },
    {
      label: t("Paid"),
      note: run.paidOn && t("On {0}", formatDay(run.paidOn)),
    },
  ]
  return (
    <ol className="page-row" aria-label={t("Status")}>
      {steps.map(({ label, note }, index) => {
        const done = index <= reached
        return (
          <li
            key={label}
            aria-current={index === reached ? "step" : undefined}
            className="col-span-4 flex gap-2.5 text-sm"
          >
            <span
              aria-hidden
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full border",
                done
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-muted-foreground"
              )}
            >
              {done ? <Check className="size-3" strokeWidth={2.5} /> : null}
            </span>
            <span className="min-w-0">
              <span
                className={cn(
                  "block leading-5",
                  done ? "font-medium" : "text-muted-foreground"
                )}
              >
                {label}
                <span className="sr-only">
                  {done ? t(", done") : t(", not yet")}
                </span>
              </span>
              {done && note ? (
                <span className="block text-xs text-muted-foreground">
                  {note}
                </span>
              ) : null}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
