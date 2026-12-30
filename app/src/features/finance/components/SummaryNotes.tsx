import { Link } from "react-router-dom"
import { formatPeriod, money } from "@/lib/erp-format"
import type { FinanceSummary } from "../types"

/** What the figures leave out, so nobody reads the net as final profit. */
export function SummaryNotes({ summary }: { summary: FinanceSummary }) {
  return (
    <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
      {summary.unpaidPayroll.map((run) => (
        <li key={run._id}>
          The payroll for{" "}
          <Link
            to={`/payroll/runs/${run._id}`}
            className="text-foreground underline underline-offset-3"
          >
            {formatPeriod(run.period)}
          </Link>{" "}
          is approved but not paid, so its {money(run.cost)} birr is not counted
        </li>
      ))}
      {summary.salesWithoutRate > 0 ? (
        <li>
          {summary.salesWithoutRate} sales are left out: no birr exchange rate
          is known for them
        </li>
      ) : null}
      <li>
        The cost of the goods sold is only counted if you add it as an expense,
        for example under Stock purchases
      </li>
    </ul>
  )
}
