/*
 * The page stretches a little when it is scrolled past its top or bottom, and
 * settles back. For the mouse wheel and touchpad only: phones, touch screens
 * and Apple computers already do this by themselves.
 */

/** The furthest the opposite side of the screen can move, in pixels */
const REACH = 34
/** How much scrolling it takes to get near that */
const RESISTANCE = 260
/** How fast the pull lets go, and how fast the page follows it, in ms */
const RELEASE = 130
const FOLLOW = 60

const NATIVE = /Mac|iP(hone|ad|od)/.test(navigator.platform)

function canScroll(el: Element, down: boolean) {
  const room = el.scrollHeight - el.clientHeight
  if (room <= 1) return false
  return down ? el.scrollTop < room - 1 : el.scrollTop > 1
}

/** Something under the pointer, or the page itself, still has room to move. */
function stillScrolling(
  from: EventTarget | null,
  area: Element,
  down: boolean
) {
  let el = from instanceof Element ? from : null
  while (el && el !== area) {
    if (
      canScroll(el, down) &&
      /auto|scroll/.test(getComputedStyle(el).overflowY)
    ) {
      return true
    }
    el = el.parentElement
  }
  return canScroll(area, down)
}

/** `page` is the only child of `area`, which scrolls it. */
export function stretchAtEnds(area: HTMLElement, page: HTMLElement) {
  if (NATIVE) return () => {}

  // Both are positive past the bottom and negative past the top
  let pull = 0
  let shown = 0
  let last = 0
  let frame = 0

  const reset = () => {
    cancelAnimationFrame(frame)
    frame = pull = shown = 0
    page.style.removeProperty("scale")
    page.style.removeProperty("transform-origin")
    area.style.removeProperty("overflow-y")
  }

  const step = (now: number) => {
    const passed = Math.max(now - last, 0)
    last = now
    pull *= Math.exp(-passed / RELEASE)
    const goal =
      Math.sign(pull) * REACH * (1 - Math.exp(-Math.abs(pull) / RESISTANCE))
    shown += (goal - shown) * (1 - Math.exp(-passed / FOLLOW))
    if (Math.abs(shown) < 0.2 && Math.abs(goal) < 0.2) return reset()
    page.style.transformOrigin = shown > 0 ? "50% 100%" : "50% 0"
    page.style.scale = `1 ${1 + Math.abs(shown) / area.clientHeight}`
    frame = requestAnimationFrame(step)
  }

  const onWheel = (e: WheelEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey) return
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
    if (stillScrolling(e.target, area, e.deltaY > 0)) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return

    // Firefox can count in lines instead of pixels
    pull += e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 33 : e.deltaY
    if (frame) return
    // A page that fits has no scrollbar, and stretching must not give it one
    if (area.scrollHeight <= area.clientHeight) area.style.overflowY = "hidden"
    last = performance.now()
    frame = requestAnimationFrame(step)
  }

  area.addEventListener("wheel", onWheel, { passive: true })
  return () => {
    area.removeEventListener("wheel", onWheel)
    reset()
  }
}
