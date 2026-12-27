import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ReportTransaction } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { formatDate } from "@/lib/date"
import { t } from "@/lib/i18n"

function formatProductLabel(name: string, price?: number): string {
  if (price != null && !Number.isNaN(price)) {
    return `${name} (${price.toFixed(2)})`
  }
  return name
}

type Props = {
  data: ReportTransaction[]
  currency: CurrencyCode
}

export function ReportTransactionsTable({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        {t("No transactions found for the selected period.")}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {data.map((transaction) => (
        <div
          key={transaction._id}
          className="overflow-hidden rounded-xl border"
        >
          <div className="flex items-center justify-between gap-x-3 gap-y-0.5 bg-muted/50 px-4 py-2 text-sm max-md:flex-col max-md:items-start">
            <div className="flex items-center gap-3">
              <span className="font-medium">{transaction.invoiceNumber}</span>
              <span className="text-muted-foreground">
                {transaction.salesName || "—"}
              </span>
              {transaction.customerName ? (
                <span className="text-muted-foreground">
                  {transaction.customerName}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
              <span>{transaction.storeName}</span>
              <span>
                {transaction.date
                  ? formatDate(transaction.date)
                  : "—"}
              </span>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Product")}</TableHead>
                <TableHead className="text-right">{t("Qty")}</TableHead>
                <TableHead className="text-right">{t("Payment")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transaction.items.map((item, idx) => {
                const priceParts: string[] = []
                if (item.eur) priceParts.push(`€${item.eur}`)
                if (item.usd) priceParts.push(`$${item.usd}`)
                if (item.birr) priceParts.push(`Br${item.birr}`)
                if (item.visa) priceParts.push(`Visa $${item.visa}`)
                if (item.gbp) priceParts.push(`£${item.gbp}`)

                return (
                  <TableRow key={idx}>
                    <TableCell className="text-sm font-medium whitespace-normal">
                      {formatProductLabel(
                        item.product.name,
                        item.product.price
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {priceParts.join(" | ") || "—"}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      ))}
    </div>
  )
}
