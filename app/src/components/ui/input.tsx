import * as React from "react"

import { EthiopianDateInput } from "@/components/ui/date-input"
import { language } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  function Input({ className, type, onWheel, autoFocus, ...props }, ref) {
    if (type === "date" && language === "am") {
      return <EthiopianDateInput {...props} />
    }
    return (
      <input
        ref={ref}
        type={type}
        // On a phone this would open the keyboard over half the form
        autoFocus={
          autoFocus && !window.matchMedia("(max-width: 639px)").matches
        }
        onWheel={(e) => {
          // Scrolling the page must never change an amount
          if (type === "number") e.currentTarget.blur()
          onWheel?.(e)
        }}
        data-slot="input"
        className={cn(
          "h-10 w-full min-w-0 rounded-lg border border-input bed px-3 text-base leading-none transition-colors outline-none file:mr-3 file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 max-sm:h-11 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 max-sm:[&[type=date]]:px-2 max-sm:[&[type=date]]:text-sm [&[type=file]]:py-1.25",
          className
        )}
        {...props}
      />
    )
  }
)

export { Input }
