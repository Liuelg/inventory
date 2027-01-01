import { useId, useState, type FormEvent, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { Link, useLocation } from "react-router-dom"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { FormActions } from "@/components/ui/form-actions"
import { useCurrentModule } from "@/hooks/useSidebar"
import { showDone } from "@/lib/notice"
import { money } from "@/lib/erp-format"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"

/* Building blocks shared by every page */

/** Table columns that hold amounts */
export const NUMBER_CELL =
  "text-right font-sans text-[13px] whitespace-nowrap tabular-nums"

/** The one surface these pages use */
export const PANEL = "panel rounded-xl border border-border bg-card"

/** A figure that leads its page or section */
export const FIGURE =
  "font-heading text-[26px] leading-tight font-normal tracking-tight tabular-nums"

export function PageHeader({
  title,
  description,
  children,
}: {
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
}) {
  // On a phone the bar above already says which page this is
  const { pathname } = useLocation()
  const { current } = useCurrentModule()
  const inBar = current?.items.some(({ to }) => to === pathname)
  return (
    <header
      className={cn(
        "page-row items-start gap-y-4",
        inBar && !description && !children && "max-md:sr-only"
      )}
    >
      <div className={cn(children && "@2xl:col-span-6")}>
        <h1
          className={cn(
            "text-[28px] leading-tight font-medium text-balance break-words",
            inBar && "max-md:sr-only"
          )}
        >
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children ? (
        <div className="flex flex-wrap gap-2 @2xl:col-span-6 @2xl:justify-end">
          {children}
        </div>
      ) : null}
    </header>
  )
}

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p className="error-nudge text-sm text-destructive" role="alert">
      {children}
    </p>
  )
}

export type Stat = { label: string; value: string; note?: string }

/** Figures in one row on the page itself. The first one leads. */
export function Stats({
  items,
  loading,
}: {
  items: Stat[]
  loading?: boolean
}) {
  return (
    <dl className="page-row items-start gap-y-5 border-y border-border py-5">
      {items.map(({ label, value, note }) => (
        <div
          key={label}
          className={cn(
            "col-span-6 last:odd:col-span-12 @5xl:col-span-3 @5xl:last:odd:col-span-3",
            items.length === 3 && "@2xl:col-span-4 @2xl:last:odd:col-span-4"
          )}
        >
          <dt className="text-sm text-subtle-foreground">{label}</dt>
          <dd className={cn(FIGURE, "mt-1 wrap-anywhere")}>
            {loading ? <Skeleton className="h-8 w-24" /> : value}
          </dd>
          {note ? (
            <dd className="mt-0.5 text-xs text-muted-foreground">{note}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  )
}

/** Names with an amount each, and a bar for how they compare. */
export function AmountList({
  title,
  rows,
  empty,
  className,
}: {
  title: string
  rows: { name: string; amount: number }[]
  empty: string
  className?: string
}) {
  const largest = Math.max(...rows.map((row) => row.amount), 0)
  return (
    <section className={cn("min-w-0", className)}>
      <h2 className="text-base font-medium">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <dl className="mt-3 flex flex-col gap-3.5">
          {rows.map(({ name, amount }) => (
            <div key={name}>
              <div className="flex justify-between gap-4 text-sm">
                <dt className="min-w-0 truncate text-subtle-foreground">
                  {t(name)}
                </dt>
                <dd className="font-sans text-[13px] tabular-nums">
                  {money(amount)}
                </dd>
              </div>
              {rows.length > 1 ? (
                <div
                  aria-hidden
                  className="bar-grow mt-1.5 h-1.5 min-w-0.5 rounded-r-[2px] bg-brand"
                  style={{
                    width: `${largest > 0 ? (Math.max(amount, 0) / largest) * 100 : 0}%`,
                  }}
                />
              ) : null}
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

/** A dropdown above a table, as tall as the inputs beside it. */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  className?: string
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          "data-[size=default]:h-10 max-sm:data-[size=default]:h-11",
          className
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** The name in a clickable table row, so the keyboard can open it too. */
export function RowLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      data-morph-title={to}
      onClick={(e) => e.stopPropagation()}
      className="rounded-sm font-medium outline-none hover:underline hover:underline-offset-3 focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </Link>
  )
}

export function Field({
  label,
  hint,
  className,
  ...props
}: { label: string; hint?: string } & React.ComponentProps<typeof Input>) {
  const id = useId()
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder = t("Choose"),
  disabled,
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  disabled?: boolean
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          id={id}
          className="w-full data-[size=default]:h-10 max-sm:data-[size=default]:h-11"
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** One thing that is on or off. */
export function SwitchField({
  label,
  checked,
  onChange,
  disabled,
  note,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  note?: string
}) {
  const id = useId()
  return (
    <div className="flex items-center gap-2.5 text-sm">
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
      />
      <label htmlFor={id}>{label}</label>
      {note ? <span className="text-muted-foreground">{note}</span> : null}
    </div>
  )
}

/**
 * A part of a long form that folds away. Closed, it shows `summary`. What is
 * inside stays in the form: a field that still needs something opens it.
 */
export function FormSection({
  title,
  summary,
  defaultOpen = true,
  children,
}: {
  title: string
  summary?: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const id = useId()
  const [open, setOpen] = useState(defaultOpen)

  function openForInvalid(e: FormEvent) {
    if (open) return
    setOpen(true)
    // The browser can only point at a field that is in view
    const { form } = e.target as HTMLInputElement
    requestAnimationFrame(() => form?.reportValidity())
  }

  return (
    <section className="border-t border-border first:border-0">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex h-11 w-full items-center gap-3 rounded-md text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {title}
          <span className="min-w-0 flex-1 truncate text-right font-normal text-muted-foreground">
            {open ? null : summary}
          </span>
          <ChevronDown
            aria-hidden
            strokeWidth={1.5}
            className={cn(
              "size-4 shrink-0 text-muted-foreground duration-200 motion-safe:transition-transform",
              open && "rotate-180"
            )}
          />
        </button>
      </h3>
      <div
        id={id}
        role="group"
        aria-label={title}
        onInvalidCapture={openForInvalid}
        className={cn(
          "grid duration-200 ease-out",
          // Opening shows it at once, so a field in it can be focused
          open
            ? "grid-rows-[1fr] motion-safe:transition-[grid-template-rows]"
            : "invisible grid-rows-[0fr] motion-safe:transition-[grid-template-rows,visibility]"
        )}
      >
        {/* Wider than it looks, so focus rings aren't cut off */}
        <div className="relative -mx-1 min-h-0 overflow-hidden px-1">
          <div className="grid gap-4 pt-1 pb-5 sm:grid-cols-2">{children}</div>
        </div>
      </div>
    </section>
  )
}

/**
 * A dialog with a form. Render it only while it is open, so it starts from
 * fresh values. `onSubmit` closes it by resolving; what it throws is shown.
 */
export function FormDialog({
  title,
  submitLabel = t("Save"),
  onSubmit,
  onClose,
  wide = false,
  children,
}: {
  title: string
  submitLabel?: string
  onSubmit: () => Promise<unknown>
  onClose: () => void
  wide?: boolean
  children: ReactNode
}) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setIsPending(true)
    try {
      await onSubmit()
      onClose()
      showDone()
    } catch (err) {
      setError((err as Error).message)
      setIsPending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className={cn(
          "max-h-[90vh] overflow-auto",
          wide ? "sm:max-w-2xl" : "sm:max-w-md"
        )}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {children}
          <ErrorText>{error}</ErrorText>
          <FormActions>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("Cancel")}
            </Button>
            <Button type="submit" pending={isPending}>
              {isPending ? t("Saving…") : submitLabel}
            </Button>
          </FormActions>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Same rules as FormDialog, for a yes or no question. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
  onClose,
}: {
  title: string
  description: string
  confirmLabel: string
  destructive?: boolean
  onConfirm: () => Promise<unknown>
  onClose: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function confirm() {
    setError(null)
    setIsPending(true)
    try {
      await onConfirm()
      onClose()
      showDone()
    } catch (err) {
      setError((err as Error).message)
      setIsPending(false)
    }
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <ErrorText>{error}</ErrorText>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
          <Button
            variant={destructive ? "destructive" : "default"}
            pending={isPending}
            onClick={confirm}
          >
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
