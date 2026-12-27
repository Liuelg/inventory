import { useState } from "react"
import { PageHeader } from "@/components/PageHeader"
import { AccountTable } from "../components/AccountTable"
import { AccountForm } from "../components/AccountForm"
import { t } from "@/lib/i18n"

export function AccountsPage() {
  const [formOpen, setFormOpen] = useState(false)

  return (
    <div className="flex w-full flex-col gap-4">
      <PageHeader
        title={t("Accounts")}
        description={t("Staff accounts and roles")}
        action={{ label: t("Add account"), onClick: () => setFormOpen(true) }}
      />
      <AccountTable />
      <AccountForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSuccess={() => setFormOpen(false)}
      />
    </div>
  )
}
