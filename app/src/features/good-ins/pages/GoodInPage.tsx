import { PageHeader } from "@/components/erp"
import { GoodInTable } from "../components/GoodInTable"
import { t } from "@/lib/i18n"

export function GoodInPage() {
  return (
    <div className="page-grid page-fill grid-rows-[auto_minmax(18rem,1fr)] gap-y-5">
      <PageHeader
        title={t("Stock in")}
        description={t("Review and accept stock sent from the warehouse")}
      />
      <GoodInTable />
    </div>
  )
}
