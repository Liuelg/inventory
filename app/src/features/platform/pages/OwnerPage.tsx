import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { AuthLayout } from "@/layout/auth-layout"
import { APP_NAME } from "@/lib/demo"
import { clearOwnerToken, getOwnerToken, OwnerSignedOutError } from "../api"
import { CompanyList } from "../components/CompanyList"
import { OwnerLogin } from "../components/OwnerLogin"
import { useCompanies } from "../hooks"
import { t } from "@/lib/i18n"

export function OwnerPage() {
  const [signedIn, setSignedIn] = useState(() => Boolean(getOwnerToken()))
  const queryClient = useQueryClient()

  if (!signedIn) {
    return (
      <AuthLayout>
        <OwnerLogin onSignedIn={() => setSignedIn(true)} />
      </AuthLayout>
    )
  }

  return (
    <OwnerHome
      onSignOut={() => {
        clearOwnerToken()
        queryClient.removeQueries({ queryKey: ["platform"] })
        setSignedIn(false)
      }}
    />
  )
}

function OwnerHome({ onSignOut }: { onSignOut: () => void }) {
  const { error } = useCompanies()

  if (error instanceof OwnerSignedOutError) {
    return (
      <AuthLayout>
        <div className="flex flex-col items-center gap-4 text-sm">
          <p>{t("Your session has ended")}</p>
          <Button onClick={onSignOut}>{t("Sign in again")}</Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <div className="min-h-svh bg-background pt-(--safe-top)">
      <header className="flex h-12 items-center justify-between border-b border-border px-4 sm:px-6">
        <span className="text-sm font-medium">{APP_NAME}</span>
        <Button variant="ghost" size="sm" onClick={onSignOut}>
          {t("Log out")}
        </Button>
      </header>
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <CompanyList />
      </main>
    </div>
  )
}
