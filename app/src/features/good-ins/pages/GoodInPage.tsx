import { PageHeader } from "@/components/PageHeader"
import { GoodInTable } from "../components/GoodInTable"

export function GoodInPage() {
  return (
    <div className="page-fill w-full gap-4">
      <PageHeader
        title="Stock in"
        description="Review and accept stock sent from the warehouse"
      />
      <GoodInTable />
    </div>
  )
}
