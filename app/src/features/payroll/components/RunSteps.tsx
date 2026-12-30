import { Check } from "lucide-react"
import { formatDay } from "@/lib/erp-format"
import { cn } from "@/lib/utils"
import type { PayrollRunSummary, RunStatus } from "../types"

const ORDER: RunStatus[] = ["draft", "approved", "paid"]

/** How far a payroll has come: draft, approved, paid. */
export function RunSteps({ run }: { run: PayrollRunSummary }) {
  const reached = ORDER.indexOf(run.status)
  const steps = [
    { label: "Draft", note: run.createdBy && `By ${run.createdBy}` },
    { label: "Approved", note: run.approvedBy && `By ${run.approvedBy}` },
    { label: "Paid", note: run.paidOn && `On ${formatDay(run.paidOn)}` },
  ]
  return (
    <ol className="page-row" aria-label="Status">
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
                <span className="sr-only">{done ? ", done" : ", not yet"}</span>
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
