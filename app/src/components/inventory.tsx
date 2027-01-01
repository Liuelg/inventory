import type { ReactNode } from "react"
import { X } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { ProductImageCell } from "@/components/ProductImageCell"
import { Button } from "@/components/ui/button"
import { FormActions } from "@/components/ui/form-actions"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"

/* Building blocks shared by the Inventory & Sales pages, on top of erp.tsx */

/** Asks before something is deleted. Render it only while it is open. */
export function DeleteDialog({
  title,
  description,
  action = t("Delete"),
  onConfirm,
  onClose,
}: {
  title: string
  description: string
  action?: string
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** The facts at the top of a detail pop-up. Those without a value are left out. */
export function Details({
  items,
}: {
  items: { label: string; value: ReactNode; wide?: boolean }[]
}) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-4 text-sm">
      {items.map(({ label, value, wide }) =>
        value ? (
          <div key={label} className={cn("min-w-0", wide && "col-span-2")}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words">{value}</dd>
          </div>
        ) : null
      )}
    </dl>
  )
}

/** The products of a record, one under the other. */
export function ProductLines({
  items,
}: {
  items: { name: string; image?: string; note?: string; amount: string }[]
}) {
  return (
    <section>
      <h3 className="text-sm font-medium">{t("Items")}</h3>
      <ul className="mt-1 divide-y divide-border">
        {items.map(({ name, image, note, amount }, i) => (
          <li key={i} className="flex items-center gap-3 py-2.5 text-sm">
            <ProductImageCell image={image} altName={name} />
            <div className="min-w-0 flex-1">
              <p className="break-words">{name}</p>
              {note ? (
                <p className="text-xs text-muted-foreground">{note}</p>
              ) : null}
            </div>
            <span className="font-sans text-[13px] whitespace-nowrap tabular-nums">
              {amount}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The two buttons every form ends with. */
export function FormButtons({
  submitLabel,
  pending,
  onCancel,
}: {
  submitLabel: string
  pending: boolean
  onCancel: () => void
}) {
  return (
    <FormActions>
      <Button type="button" variant="outline" onClick={onCancel}>
        {t("Cancel")}
      </Button>
      <Button type="submit" pending={pending}>
        {submitLabel}
      </Button>
    </FormActions>
  )
}

/** Takes one line out of a form. */
export function RemoveLine({
  label,
  disabled,
  onClick,
  className,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  className?: string
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "size-10 text-muted-foreground hover:text-destructive",
        className
      )}
    >
      <X strokeWidth={1.5} />
    </Button>
  )
}
