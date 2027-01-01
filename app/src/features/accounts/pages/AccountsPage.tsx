import { useState } from "react"
import { PageHeader } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { AccountTable } from "../components/AccountTable"
import { AccountForm } from "../components/AccountForm"
import { t } from "@/lib/i18n"

export function AccountsPage() {
  const [formOpen, setFormOpen] = useState(false)

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Accounts")}
        description={t(
          "Who can sign in. New accounts are for employees in HR."
        )}
      >
        <Button onClick={() => setFormOpen(true)}>
          <Plus data-icon="inline-start" />
          {t("Add account")}
        </Button>
      </PageHeader>
      <AccountTable />
      {formOpen ? <AccountForm onClose={() => setFormOpen(false)} /> : null}
    </div>
  )
}
