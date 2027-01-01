import * as React from "react"
import { Switch as SwitchPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "group/switch relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-muted-foreground/45 p-0.5 transition-colors duration-200 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 data-[state=checked]:bg-brand max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-3",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-4 rounded-full metal duration-200 ease-out group-active/switch:scale-90 data-[state=checked]:translate-x-4 motion-safe:transition-transform" />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
