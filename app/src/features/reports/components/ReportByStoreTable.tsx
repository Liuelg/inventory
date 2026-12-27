import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ReportByStoreItem } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { t } from "@/lib/i18n"

type Props = {
  data: ReportByStoreItem[]
  currency: CurrencyCode
}

export function ReportByStoreTable({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        {t("No store data found for the selected period.")}
      </div>
    )
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader className="sticky top-0 z-10 bg-background">
          <TableRow>
            <TableHead className="bg-background">{t("Store")}</TableHead>
            <TableHead className="bg-background text-right">
              {t("Records")}
            </TableHead>
            <TableHead className="bg-background text-right">
              {t("Quantity")}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item) => (
            <TableRow key={item.store._id}>
              <TableCell className="font-medium">{item.store.name}</TableCell>
              <TableCell className="text-right">{item.records}</TableCell>
              <TableCell className="text-right">{item.quantity}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
