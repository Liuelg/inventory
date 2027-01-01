import { useState } from "react"
import { Button } from "@/components/ui/button"
import { PasswordInput } from "@/components/PasswordInput"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AuthStep } from "@/layout/auth-layout"
import { platformApi } from "../api"
import { t } from "@/lib/i18n"

export function OwnerLogin({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setIsPending(true)
    try {
      await platformApi.login(email, password)
      onSignedIn()
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to sign in"))
      setIsPending(false)
    }
  }

  return (
    <AuthStep
      title={t("Owner sign in")}
      note={<p>{t("For managing companies, not for staff accounts")}</p>}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <div className="grid gap-2">
          <Label htmlFor="owner-email">{t("Email")}</Label>
          <Input
            id="owner-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="owner-password">{t("Password")}</Label>
          <PasswordInput
            id="owner-password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" size="lg" pending={isPending}>
          {isPending ? t("Signing in…") : t("Sign in")}
        </Button>
      </form>
    </AuthStep>
  )
}
