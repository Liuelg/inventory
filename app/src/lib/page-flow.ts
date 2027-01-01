import { t } from "@/lib/i18n"

export type Direction = "in" | "out" | "across"

const isInside = (path: string, parent: string) =>
  path !== parent && (parent === "/" || path.startsWith(`${parent}/`))

/** Going into something, back out of it, or to a page beside it. */
export function directionOf(from: string, to: string): Direction {
  if (isInside(to, from)) return "in"
  if (isInside(from, to)) return "out"
  return "across"
}

/** Is the page changing with an animation right now? */
export const isFlowing = () => "flow" in document.documentElement.dataset

const AREA = ".app-content"
/** How long the old page may stay up while the next one gets its data */
const DATA_WAIT = 350

const find = (selector: string) =>
  document.querySelector<HTMLElement>(`${AREA} ${selector}`)

async function pageHasData() {
  const until = performance.now() + DATA_WAIT
  while (
    performance.now() < until &&
    find(
      `[data-slot="skeleton"], [role="status"][aria-label="${t("Loading")}"]`
    )
  ) {
    await new Promise((resolve) => setTimeout(resolve, 16))
  }
}

/**
 * Changes the page as one movement: the old page leaves while the next arrives,
 * and what was clicked turns into what opens. A module's card (data-morph-page)
 * grows into its page, a name in a list (data-morph-title) becomes the heading.
 * Browsers without view transitions just change the page.
 */
export function flowToPage(from: string, to: string, update: () => void) {
  if (
    from === to ||
    !document.startViewTransition ||
    !document.querySelector(AREA) ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    update()
    return
  }

  const root = document.documentElement
  const named: HTMLElement[] = []
  const name = (element: HTMLElement | null, value: string) => {
    if (!element) return
    element.style.viewTransitionName = value
    named.push(element)
  }
  const clearNames = () => {
    for (const element of named.splice(0)) element.style.viewTransitionName = ""
  }
  /** Names one side of the change. `other` is the path on the other side. */
  const nameSide = (other: string) => {
    const path = CSS.escape(other)
    const card = find(`[data-morph-page~="${path}"]`)
    if (card) {
      const { backgroundColor } = getComputedStyle(card)
      root.style.setProperty("--flow-card", backgroundColor)
    }
    name(card ?? document.querySelector<HTMLElement>(AREA), "page")
    name(find(`[data-morph-title="${path}"]`) ?? find("h1"), "page-title")
    return !!card
  }

  // Marks the running change, so an older one ending can't clean up after it
  const id = String(performance.now())
  let usesCard = nameSide(to)
  root.dataset.flow = directionOf(from, to)
  root.dataset.flowId = id

  const transition = document.startViewTransition(async () => {
    clearNames()
    update()
    await pageHasData()
    usesCard = nameSide(from) || usesCard
    root.toggleAttribute("data-flow-card", usesCard)
  })
  // Rejects when another click cuts it short; the page has changed all the same
  transition.ready.catch(() => {})
  transition.finished
    .catch(() => {})
    .finally(() => {
      clearNames()
      if (root.dataset.flowId !== id) return
      delete root.dataset.flow
      delete root.dataset.flowId
      root.removeAttribute("data-flow-card")
      root.style.removeProperty("--flow-card")
    })
}
