import { useState } from "react"
import { FormActions } from "@/components/ui/form-actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useStores } from "@/features/stores/hooks"
import { useCreateAccount } from "../hooks"
import { t } from "@/lib/i18n"

interface AccountFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

type AccountFormState = {
  name: string
  email: string
  phone: string
  password: string
  confirmPassword: string
  role: "sales" | "stock"
  store: string
}

const initialState: AccountFormState = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  role: "stock",
  store: "",
}

export function AccountForm({
  open,
  onOpenChange,
  onSuccess,
}: AccountFormProps) {
  const [form, setForm] = useState<AccountFormState>(initialState)
  const [error, setError] = useState<string | null>(null)
  const { data: stores } = useStores()
  const create = useCreateAccount()

  function setField<Key extends keyof AccountFormState>(
    key: Key,
    value: AccountFormState[Key]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!form.name.trim()) {
      setError(t("Name is required"))
      return
    }
    if (!form.password) {
      setError(t("Password is required"))
      return
    }
    if (form.password.length < 8) {
      setError(t("Password must be at least 8 characters"))
      return
    }
    if (form.password !== form.confirmPassword) {
      setError(t("Passwords do not match"))
      return
    }
    if (form.role === "sales" && !form.store) {
      setError(t("Store is required for sales users"))
      return
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim() || undefined,
      phone: form.phone.trim() || undefined,
      password: form.password,
      role: form.role,
      store: form.role === "sales" ? form.store : undefined,
    }

    create.mutate(payload, {
      onSuccess: () => {
        setForm(initialState)
        onSuccess?.()
      },
      onError: (err) => setError(err.message),
    })
  }

  const isPending = create.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>{t("Add account")}</DialogTitle>
          <DialogDescription>
            {t("They sign in with the email or phone you enter here")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="account-name">{t("Name")}</Label>
            <Input
              id="account-name"
              placeholder={t("Full name")}
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="account-email">{t("Email (optional)")}</Label>
            <Input
              id="account-email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="account-phone">{t("Phone (optional)")}</Label>
            <Input
              id="account-phone"
              type="tel"
              placeholder="+2519..."
              value={form.phone}
              onChange={(e) => setField("phone", e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="account-role">{t("Role")}</Label>
            <Select
              value={form.role}
              onValueChange={(v) => setField("role", v as "sales" | "stock")}
            >
              <SelectTrigger id="account-role">
                <SelectValue placeholder={t("Select role")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sales">{t("Sales (Store)")}</SelectItem>
                <SelectItem value="stock">{t("Stock (Warehouse)")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.role === "sales" ? (
            <div className="grid gap-2">
              <Label htmlFor="account-store">{t("Store")}</Label>
              <Select
                value={form.store}
                onValueChange={(v) => setField("store", v)}
              >
                <SelectTrigger id="account-store">
                  <SelectValue placeholder={t("Select store")} />
                </SelectTrigger>
                <SelectContent>
                  {stores?.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="account-password">{t("Password")}</Label>
            <Input
              id="account-password"
              type="password"
              placeholder={t("At least 8 characters")}
              value={form.password}
              onChange={(e) => setField("password", e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="account-confirm">{t("Confirm password")}</Label>
            <Input
              id="account-confirm"
              type="password"
              placeholder={t("Repeat password")}
              value={form.confirmPassword}
              onChange={(e) => setField("confirmPassword", e.target.value)}
            />
          </div>

          <FormActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? t("Saving…") : t("Add account")}
            </Button>
          </FormActions>
        </form>
      </DialogContent>
    </Dialog>
  )
}
