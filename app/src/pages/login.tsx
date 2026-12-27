import { useState } from "react"
import { yupResolver } from "@hookform/resolvers/yup"
import { useForm, type SubmitHandler } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { useQueryClient } from "@tanstack/react-query"
import { isNative } from "@/lib/native.ts"
import {
  findCompany,
  getStoredCompany,
  login,
  setStoredCompany,
  type Company,
} from "@/lib/auth.ts"
import {
  companySchema,
  loginSchema,
  type CompanyFormValues,
  type LoginFormValues,
} from "@/lib/auth-schemas.ts"
import {
  DEMO_ACCOUNTS,
  DEMO_COMPANY,
  DEMO_PASSWORD,
  IS_DEMO,
} from "@/lib/demo.ts"
import { t } from "@/lib/i18n"

export function LoginPage() {
  const [company, setCompany] = useState<Company | null>(() =>
    IS_DEMO ? DEMO_COMPANY : getStoredCompany()
  )

  const choose = (next: Company | null) => {
    setStoredCompany(next)
    setCompany(next)
  }

  return company ? (
    <AccountStep company={company} onChangeCompany={() => choose(null)} />
  ) : (
    <CompanyStep onFound={choose} />
  )
}

function CompanyStep({ onFound }: { onFound: (company: Company) => void }) {
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CompanyFormValues>({
    resolver: yupResolver(companySchema),
    defaultValues: { code: "" },
  })

  const onSubmit: SubmitHandler<CompanyFormValues> = async ({ code }) => {
    try {
      setServerError(null)
      onFound(await findCompany(code))
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : t("Failed to find the company")
      )
    }
  }

  return (
    <Card>
      <CardHeader className="border-b pb-4">
        <CardTitle className="text-lg font-medium">
          {t("Your company")}
        </CardTitle>
        <CardDescription>
          {t("Enter the code your administrator gave you")}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="flex flex-col gap-4 py-6">
          {serverError ? (
            <p className="text-sm text-destructive" role="alert">
              {serverError}
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="company-code">{t("Company code")}</Label>
            <Input
              id="company-code"
              type="text"
              autoComplete="organization"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              className="font-mono uppercase"
              aria-invalid={Boolean(errors.code)}
              {...register("code")}
            />
            {errors.code ? (
              <p className="text-sm text-destructive" role="alert">
                {errors.code.message}
              </p>
            ) : null}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 border-t bg-transparent pt-6">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t("Checking…") : t("Continue")}
          </Button>
          {/* The phone app has no address bar to open /owner with */}
          {isNative ? (
            <Button asChild variant="link" size="sm">
              <Link to="/owner">{t("Owner sign in")}</Link>
            </Button>
          ) : null}
        </CardFooter>
      </form>
    </Card>
  )
}

function AccountStep({
  company,
  onChangeCompany,
}: {
  company: Company
  onChangeCompany: () => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
    },
  })

  const onSubmit: SubmitHandler<LoginFormValues> = async (data) => {
    try {
      setServerError(null)
      const user = await login({
        company: company.code,
        identifier: data.identifier,
        password: data.password,
      })

      // Nothing cached for a previous account may show up in this one
      queryClient.clear()
      queryClient.setQueryData(["auth", "session"], user)
      navigate("/", { replace: true })
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : t("Failed to sign in")
      )
    }
  }

  return (
    <Card>
      <CardHeader className="border-b pb-4">
        <CardTitle className="text-lg font-medium">
          {t("Sign in to {0}", company.name)}
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span>{t("Use your email or phone number")}</span>
          {IS_DEMO ? null : (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0"
              onClick={onChangeCompany}
            >
              {t("Change company")}
            </Button>
          )}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="flex flex-col gap-4 py-6">
          {IS_DEMO ? (
            <div className="flex flex-col gap-2 rounded-md border bg-muted/50 p-3">
              <p className="text-sm font-medium">
                Demo: sign in with one click
              </p>
              <p className="text-xs text-muted-foreground">
                Sample data only, reset every day
              </p>
              <div className="flex flex-col gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <Button
                    key={account.identifier}
                    type="button"
                    variant="outline"
                    className="h-auto justify-start py-2 text-left"
                    disabled={isSubmitting}
                    onClick={() =>
                      onSubmit({
                        identifier: account.identifier,
                        password: DEMO_PASSWORD,
                      })
                    }
                  >
                    <span className="flex flex-col">
                      <span>{account.role}</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {account.description}
                      </span>
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
          {serverError ? (
            <p className="text-sm text-destructive" role="alert">
              {serverError}
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="login-identifier">{t("Email or phone")}</Label>
            <Input
              id="login-identifier"
              type="text"
              autoComplete="username"
              placeholder={t("you@example.com or +2519...")}
              aria-invalid={Boolean(errors.identifier)}
              {...register("identifier")}
            />
            {errors.identifier ? (
              <p className="text-sm text-destructive" role="alert">
                {errors.identifier.message}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="login-password">{t("Password")}</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-sm text-destructive" role="alert">
                {errors.password.message}
              </p>
            ) : null}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 border-t bg-transparent pt-6">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t("Signing in…") : t("Sign in")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
