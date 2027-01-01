import { useState } from "react"
import { Ellipsis, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"

/** Something that can be done with one row of a table. */
export type RowAction = {
  label: string
  icon: LucideIcon
  onSelect: () => void
  destructive?: boolean
  disabled?: boolean
}

/** Beside the row on a computer. The icons say what they are when pointed at. */
export function RowButtons({
  actions,
  name,
}: {
  actions: RowAction[]
  name?: string
}) {
  return (
    <div className="flex justify-end gap-1">
      {actions.map(({ label, icon: Icon, onSelect, destructive, disabled }) => (
        <Button
          key={label}
          type="button"
          variant="ghost"
          size="icon-sm"
          tooltip={label}
          aria-label={name ? `${label}: ${name}` : label}
          disabled={disabled}
          onClick={onSelect}
          className={
            destructive
              ? "text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/15"
              : undefined
          }
        >
          <Icon strokeWidth={1.5} />
        </Button>
      ))}
    </div>
  )
}

/** On a phone: one button, which brings the actions up from the bottom. */
export function RowSheet({
  actions,
  name,
}: {
  actions: RowAction[]
  name?: string
}) {
  const [open, setOpen] = useState(false)
  if (actions.length === 0) return null
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-haspopup="dialog"
        aria-label={name ? t("Actions for {0}", name) : t("Actions")}
        onClick={() => setOpen(true)}
      >
        <Ellipsis />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="gap-1 rounded-t-2xl px-2 pt-2 pb-[calc(var(--safe-bottom)+0.5rem)]"
        >
          <SheetHeader className="px-3 py-2">
            <SheetTitle className="truncate">{name ?? t("Actions")}</SheetTitle>
            <SheetDescription className="sr-only">
              {t("Choose what to do")}
            </SheetDescription>
          </SheetHeader>
          {actions.map((action) => (
            <Button
              key={action.label}
              type="button"
              variant="ghost"
              disabled={action.disabled}
              className={cn(
                "h-12 justify-start gap-3 px-3 text-base font-normal",
                action.destructive && "text-destructive hover:text-destructive"
              )}
              onClick={() => {
                setOpen(false)
                action.onSelect()
              }}
            >
              <action.icon className="size-5" strokeWidth={1.5} />
              {action.label}
            </Button>
          ))}
          <Button
            type="button"
            variant="secondary"
            className="mt-1 h-12 text-base font-normal"
            onClick={() => setOpen(false)}
          >
            {t("Cancel")}
          </Button>
        </SheetContent>
      </Sheet>
    </>
  )
}
