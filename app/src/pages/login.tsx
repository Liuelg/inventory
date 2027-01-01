import { useState, type ReactNode } from "react"
import { yupResolver } from "@hookform/resolvers/yup"
import { useForm, type SubmitHandler } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"
import {
  ChevronRight,
  LayoutGrid,
  LoaderCircle,
  Package,
  ReceiptText,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import { PasswordInput } from "@/components/PasswordInput"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
import { useQueryClient } from "@tanstack/react-query"
import { ERP_MODULES, getModulesForRole } from "@/hooks/useSidebar"
import { AuthStep } from "@/layout/auth-layout"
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
import { cn } from "@/lib/utils"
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
    <AuthStep
      title={t("Which company are you with?")}
      note={<p>{t("Your administrator gave you its code")}</p>}
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-5"
      >
        <Refusal message={serverError} />
        <Field id="company-code" label={t("Company code")} error={errors.code}>
          <Input
            id="company-code"
            type="text"
            autoComplete="organization"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
            className="uppercase"
            aria-invalid={Boolean(errors.code)}
            aria-describedby={errors.code ? "company-code-error" : undefined}
            {...register("code")}
          />
        </Field>
        <Button type="submit" size="lg" pending={isSubmitting}>
          {isSubmitting ? t("Checking…") : t("Continue")}
        </Button>
        {/* The phone app has no address bar to open /owner with */}
        {isNative ? (
          <Button asChild variant="link" size="sm">
            <Link to="/owner">{t("Owner sign in")}</Link>
          </Button>
        ) : null}
      </form>
    </AuthStep>
  )
}

function Refusal({ message }: { message: string | null }) {
  return message ? (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  ) : null
}

/** Its input names the error with aria-describedby="<id>-error" */
function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: { message?: string }
  children: ReactNode
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive" role="alert">
          {error.message}
        </p>
      ) : null}
    </div>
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
  const [withPassword, setWithPassword] = useState(!IS_DEMO)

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

  const signIn: SubmitHandler<LoginFormValues> = async (data) => {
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
    <AuthStep
      title={withPassword ? company.name : t("Pick a role and look around")}
      note={
        IS_DEMO ? (
          <p>
            {t(
              "Change anything you like. It is all sample data and starts over every night."
            )}
          </p>
        ) : (
          <>
            <p>{t("Sign in with your email or phone number")}</p>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              onClick={onChangeCompany}
            >
              {t("Change company")}
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-5">
        <Refusal message={serverError} />
        {withPassword ? (
          <form
            onSubmit={handleSubmit(signIn)}
            noValidate
            className="flex flex-col gap-5"
          >
            <Field
              id="login-identifier"
              label={t("Email or phone")}
              error={errors.identifier}
            >
              <Input
                id="login-identifier"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                aria-invalid={Boolean(errors.identifier)}
                aria-describedby={
                  errors.identifier ? "login-identifier-error" : undefined
                }
                {...register("identifier")}
              />
            </Field>
            <Field
              id="login-password"
              label={t("Password")}
              error={errors.password}
            >
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "login-password-error" : undefined
                }
                {...register("password")}
              />
            </Field>
            <Button type="submit" size="lg" pending={isSubmitting}>
              {isSubmitting ? t("Signing in…") : t("Sign in")}
            </Button>
          </form>
        ) : (
          <DemoRoles
            onChoose={(identifier) =>
              signIn({ identifier, password: DEMO_PASSWORD })
            }
          />
        )}
        {IS_DEMO ? (
          <Button
            type="button"
            variant="link"
            className="h-auto self-center p-0 text-muted-foreground"
            onClick={() => {
              setServerError(null)
              setWithPassword(!withPassword)
            }}
          >
            {withPassword
              ? t("Back to the roles")
              : t("Use an account instead")}
          </Button>
        ) : null}
      </div>
    </AuthStep>
  )
}

const ROLE_LOOK: Record<string, { icon: LucideIcon; color: string }> = {
  Admin: { icon: LayoutGrid, color: "currentColor" },
  Stock: { icon: Package, color: "var(--module-inventory)" },
  Sales: { icon: ReceiptText, color: "var(--module-reports)" },
  HR: { icon: UsersRound, color: "var(--module-hr)" },
  Finance: { icon: Wallet, color: "var(--module-finance)" },
}

/** What a role finds inside, from the menu itself so the two always agree. */
function opens(role: string) {
  const modules = getModulesForRole(role.toLowerCase())
  if (modules.length === ERP_MODULES.length) return t("Every module")
  const names =
    modules.length > 1
      ? modules.map((m) => m.title)
      : // Tax invoices only show where they are switched on
        modules[0].items
          .filter((i) => i.to !== "/tax-invoices")
          .map((i) => i.title)
  return names.join(", ")
}

/** The demo has no passwords to remember: a visitor only picks a role. */
function DemoRoles({
  onChoose,
}: {
  onChoose: (identifier: string) => unknown
}) {
  const [chosen, setChosen] = useState<string | null>(null)

  const choose = async (identifier: string) => {
    setChosen(identifier)
    await onChoose(identifier)
    setChosen(null)
  }

  return (
    <ul className="flex flex-col gap-1">
      {DEMO_ACCOUNTS.map(({ role, identifier }, i) => {
        const { icon: Icon, color } = ROLE_LOOK[role]
        const isChosen = chosen === identifier
        const Mark = isChosen ? LoaderCircle : ChevronRight
        // The first one sees everything, so it is the lit one
        const isLit = i === 0
        return (
          <li key={identifier} className={cn(isLit && "mb-2")}>
            <button
              type="button"
              disabled={chosen !== null}
              aria-busy={isChosen}
              onClick={() => choose(identifier)}
              className={cn(
                "group flex min-h-16 w-full items-center gap-4 rounded-xl px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                isLit
                  ? "bg-primary part-lit text-primary-foreground hover:bg-primary/90"
                  : "hover:bg-accent",
                chosen !== null && !isChosen && "opacity-50"
              )}
            >
              <span
                aria-hidden
                style={{ color }}
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-lg",
                  !isLit && "part"
                )}
              >
                <Icon className="size-5" strokeWidth={1.5} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-medium">{role}</span>
                <span
                  className={cn(
                    "block text-sm",
                    !isLit && "text-muted-foreground"
                  )}
                >
                  {opens(role)}
                </span>
              </span>
              <Mark
                aria-hidden
                strokeWidth={1.5}
                className={cn(
                  "size-5 shrink-0",
                  !isLit && "text-muted-foreground",
                  isChosen
                    ? "animate-spin"
                    : "transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                )}
              />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
