import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ReportBreakdownItem } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { t } from "@/lib/i18n"

function formatProductLabel(name: string, price?: number): string {
  if (price != null && !Number.isNaN(price)) {
    return `${name} (${price.toFixed(2)})`
  }
  return name
}

type Props = {
  data: ReportBreakdownItem[]
  currency: CurrencyCode
}

export function ReportBreakdownTable({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        {t("No product data found for the selected period.")}
      </div>
    )
  }

  return (
    <div className="rounded-md border">
      <Table containerClassName="table-scroll rounded-md">
        <TableHeader className="sticky top-0 z-10 bg-background shadow-[0_1px_0_0_var(--border)]">
          <TableRow>
            <TableHead className="bg-background">{t("Product")}</TableHead>
            <TableHead className="bg-background text-right">
              {t("Quantity")}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...data]
            .sort((a, b) => a.product.name.localeCompare(b.product.name))
            .map((item) => (
              <TableRow key={`${item.product._id}-${item.product.price ?? 0}`}>
                <TableCell className="font-medium whitespace-normal">
                  {formatProductLabel(item.product.name, item.product.price)}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {item.quantity}
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  )
}
