import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
    <Card>
      <CardHeader className="border-b pb-4">
        <CardTitle className="text-lg font-medium">
          {t("Owner sign in")}
        </CardTitle>
        <CardDescription>
          {t("For managing companies, not for staff accounts")}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="flex flex-col gap-4 py-6">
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
            <Input
              id="owner-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </CardContent>
        <CardFooter className="border-t bg-transparent pt-6">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? t("Signing in…") : t("Sign in")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
