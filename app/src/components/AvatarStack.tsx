import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { t } from "@/lib/i18n"

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("")

/** A few people as overlapping circles. Pointing at them gives their names. */
export function AvatarStack({
  names,
  max = 4,
}: {
  names: string[]
  max?: number
}) {
  if (names.length === 0) return null
  // "+1" would take the room of the person it stands for
  const shown = names.length > max ? names.slice(0, max - 1) : names
  const rest = names.length - shown.length
  const circle =
    "flex size-7 items-center justify-center rounded-full text-[10px] font-medium ring-2 ring-card"
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={names.join(", ")}
          className="inline-flex -space-x-1.5 align-middle font-sans tracking-normal"
        >
          {shown.map((name, index) => (
            <span
              key={index}
              className={`${circle} bg-[color-mix(in_oklab,var(--brand)_24%,var(--card))]`}
            >
              {initials(name)}
            </span>
          ))}
          {rest > 0 ? (
            <span className={`${circle} bg-muted text-muted-foreground`}>
              +{rest}
            </span>
          ) : null}
        </span>
      </TooltipTrigger>
      <TooltipContent sideOffset={4}>
        {names.slice(0, 12).join(", ")}
        {names.length > 12 ? t(" and {0} more", names.length - 12) : ""}
      </TooltipContent>
    </Tooltip>
  )
}
