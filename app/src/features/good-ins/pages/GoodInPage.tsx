import { PageHeader } from "@/components/PageHeader"
import { GoodInTable } from "../components/GoodInTable"
import { t } from "@/lib/i18n"

export function GoodInPage() {
  return (
    <div className="page-fill w-full gap-4">
      <PageHeader
        title={t("Stock in")}
        description={t("Review and accept stock sent from the warehouse")}
      />
      <GoodInTable />
    </div>
  )
}
