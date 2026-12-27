import { useState } from "react"
import { FormActions } from "@/components/ui/form-actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useCreateCompany, useUpdateCompany } from "../hooks"
import type { PlatformCompany } from "../types"
import { t } from "@/lib/i18n"

interface CompanyFormProps {
  editing: PlatformCompany | null
  onClose: () => void
}

export function CompanyForm({ editing, onClose }: CompanyFormProps) {
  const [form, setForm] = useState({
    name: editing?.name ?? "",
    code: editing?.code ?? "",
    adminName: "",
    adminEmail: "",
    adminPassword: "",
  })
  const create = useCreateCompany()
  const update = useUpdateCompany()
  const isPending = create.isPending || update.isPending
  const error = create.error ?? update.error

  function field(key: keyof typeof form) {
    return {
      id: `company-${key}`,
      value: form[key],
      required: true,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        setForm((prev) => ({ ...prev, [key]: e.target.value })),
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editing) {
      update.mutate(
        { id: editing.id, payload: { name: form.name, code: form.code } },
        { onSuccess: onClose }
      )
    } else {
      create.mutate(form, { onSuccess: onClose })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit company") : t("Add company")}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? t(
                  "If you change the code, staff need the new one the next time they sign in"
                )
              : t(
                  "The company starts empty, with one admin who can add the rest"
                )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error.message}
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="company-name">{t("Company name")}</Label>
            <Input {...field("name")} maxLength={80} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="company-code">{t("Company code")}</Label>
            <Input
              {...field("code")}
              className="font-mono uppercase"
              maxLength={20}
              autoComplete="off"
              spellCheck={false}
              aria-describedby="company-code-hint"
            />
            <p id="company-code-hint" className="text-xs text-muted-foreground">
              {t(
                "What staff enter before signing in. Letters, numbers and dashes"
              )}
            </p>
          </div>
          {editing ? null : (
            <>
              <div className="grid gap-2">
                <Label htmlFor="company-adminName">{t("Admin name")}</Label>
                <Input {...field("adminName")} autoComplete="off" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="company-adminEmail">{t("Admin email")}</Label>
                <Input
                  {...field("adminEmail")}
                  type="email"
                  autoComplete="off"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="company-adminPassword">
                  {t("Admin password (at least 8 characters)")}
                </Label>
                <Input
                  {...field("adminPassword")}
                  type="password"
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
            </>
          )}
          <FormActions>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? t("Saving…")
                : editing
                  ? t("Save")
                  : t("Add company")}
            </Button>
          </FormActions>
        </form>
      </DialogContent>
    </Dialog>
  )
}
