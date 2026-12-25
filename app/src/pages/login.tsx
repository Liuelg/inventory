import { useState } from "react"
import { yupResolver } from "@hookform/resolvers/yup"
import { useForm, type SubmitHandler } from "react-hook-form"
import { useNavigate } from "react-router-dom"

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
import { login } from "@/lib/auth.ts"
import { loginSchema, type LoginFormValues } from "@/lib/auth-schemas.ts"
import { DEMO_ACCOUNTS, DEMO_PASSWORD, IS_DEMO } from "@/lib/demo.ts"

export function LoginPage() {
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
        identifier: data.identifier,
        password: data.password,
      })

      queryClient.setQueryData(["auth", "session"], user)
      navigate("/", { replace: true })
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Failed to sign in"
      )
    }
  }

  return (
    <Card>
      <CardHeader className="border-b pb-4">
        <CardTitle className="text-lg font-medium">Sign in</CardTitle>
        <CardDescription>
          Use your email or phone number
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="flex flex-col gap-4 pt-6">
          {IS_DEMO ? (
            <div className="bg-muted/50 flex flex-col gap-2 rounded-md border p-3">
              <p className="text-sm font-medium">
                Demo: sign in with one click
              </p>
              <p className="text-muted-foreground text-xs">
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
                      <span className="text-muted-foreground text-xs font-normal">
                        {account.description}
                      </span>
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
          {serverError ? (
            <p className="text-destructive text-sm" role="alert">
              {serverError}
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="login-identifier">Email or phone</Label>
            <Input
              id="login-identifier"
              type="text"
              autoComplete="username"
              placeholder="you@example.com or +2519..."
              aria-invalid={Boolean(errors.identifier)}
              {...register("identifier")}
            />
            {errors.identifier ? (
              <p className="text-destructive text-sm" role="alert">
                {errors.identifier.message}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-destructive text-sm" role="alert">
                {errors.password.message}
              </p>
            ) : null}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 border-t bg-transparent pt-6">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
