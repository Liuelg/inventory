import { useRef } from "react"
import { flushSync } from "react-dom"
import { Moon, Sun } from "lucide-react"

import { useTheme } from "@/components/theme-provider.tsx"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * Light or dark, as a pill with a sun or moon on its knob. The new colors
 * spread outward from it; without view transitions they just change.
 */
export function ThemeSwitch({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const knob = useRef<HTMLSpanElement>(null)
  const isDark =
    theme === "system"
      ? matchMedia("(prefers-color-scheme: dark)").matches
      : theme === "dark"

  const toggle = (button: HTMLElement) => {
    const root = document.documentElement
    const change = () => flushSync(() => setTheme(isDark ? "light" : "dark"))

    if (calm()) return change()

    // Not a CSS transition: the theme provider switches those off as it changes
    const slide = () =>
      knob.current?.animate(
        { transform: [`translateX(${isDark ? 24 : -24}px)`, "none"] },
        { duration: 350, easing: "cubic-bezier(0.3, 0.9, 0.3, 1)" }
      )

    if (!document.startViewTransition || root.dataset.themeWipe) {
      change()
      slide()
      return
    }

    const box = button.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y)
    )
    root.dataset.themeWipe = "on"
    const transition = document.startViewTransition(change)
    transition.ready
      .then(() => {
        slide()
        root.animate(
          {
            clipPath: [
              `circle(0 at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 650,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        )
      })
      .catch(() => {})
    void transition.finished.finally(() => delete root.dataset.themeWipe)
  }

  const Icon = isDark ? Moon : Sun
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={t("Dark mode")}
      onClick={(event) => toggle(event.currentTarget)}
      className={cn(
        "flex h-7 w-13 shrink-0 cursor-pointer items-center rounded-full bg-foreground/20 p-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        isDark && "justify-end",
        className
      )}
    >
      <span
        ref={knob}
        className={cn(
          "grid size-6 place-items-center rounded-full",
          isDark ? "bg-foreground text-background" : "bg-card text-foreground"
        )}
      >
        <Icon
          className={cn("size-3.5", isDark && "fill-current")}
          strokeWidth={2}
        />
      </span>
    </button>
  )
}
