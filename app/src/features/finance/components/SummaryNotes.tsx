import { Link } from "react-router-dom"
import { formatPeriod, money } from "@/lib/erp-format"
import type { EntryKind, FinanceSummary } from "../types"
import { t } from "@/lib/i18n"

/** What the figures leave out, so nobody reads the net as final profit. */
export function SummaryNotes({
  summary,
  about,
}: {
  summary: FinanceSummary
  /** Only what matters for money in, or for money out */
  about?: EntryKind
}) {
  const unpaid = about === "income" ? [] : summary.unpaidPayroll
  const withoutRate = about === "expense" ? 0 : summary.salesWithoutRate

  return (
    <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
      {unpaid.map((run) => (
        <li key={run._id}>
          {t("The payroll for")}{" "}
          <Link
            to={`/payroll/runs/${run._id}`}
            className="text-foreground underline underline-offset-3"
          >
            {formatPeriod(run.period)}
          </Link>{" "}
          {t(
            "is approved but not paid, so its {0} birr is not counted",
            money(run.cost)
          )}
        </li>
      ))}
      {withoutRate > 0 ? (
        <li>
          {t(
            "{0} sales are left out: no birr exchange rate is known for them",
            withoutRate
          )}
        </li>
      ) : null}
      {about === "income" ? null : (
        <li>
          {t(
            "The cost of the goods sold is only counted if you add it as an expense, for example under Stock purchases"
          )}
        </li>
      )}
    </ul>
  )
}
