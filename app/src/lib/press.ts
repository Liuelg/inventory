/*
 * A soft ring that spreads from where something was pressed. One listener for
 * the whole site, so new buttons, menu links and clickable rows get it too.
 * The ring itself is drawn by [data-pressed] in index.css.
 */

const PRESSABLE = [
  "button:not([data-variant=link], [data-slot=sidebar-rail], [role=switch])",
  "[data-slot=button]:not([data-variant=link])",
  "[data-sidebar=menu-button]",
  "nav a",
  "[role^=menuitem]",
  "[role=option]",
  "[data-press]",
  "[data-morph-page]",
  "tr.cursor-pointer",
  "label.cursor-pointer",
].join(", ")

const running = new WeakMap<Element, Animation>()

function press(target: EventTarget | null, point?: { x: number; y: number }) {
  if (!(target instanceof Element)) return
  const el = target.closest<HTMLElement>(PRESSABLE)
  if (!el || el.matches(":disabled, [aria-disabled=true], [data-disabled]")) {
    return
  }

  const box = el.getBoundingClientRect()
  const x = point ? point.x - box.left : box.width / 2
  const y = point ? point.y - box.top : box.height / 2
  const reach = Math.hypot(
    Math.max(x, box.width - x),
    Math.max(y, box.height - y)
  )
  // Its outer half fades, so it goes past the corner furthest away
  const size = reach * 1.8
  // Quieter on large surfaces, where the same colour looks much stronger
  const ink = reach > 200 ? 9 : 18
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches

  running.get(el)?.cancel()
  el.style.setProperty("--press-x", `${x}px`)
  el.style.setProperty("--press-y", `${y}px`)
  el.dataset.pressed = ""
  const ring = el.animate(
    [
      { "--press-size": still ? `${size}px` : "0px", "--press-ink": `${ink}%` },
      { "--press-ink": `${ink * 0.8}%`, offset: 0.4 },
      { "--press-size": `${size}px`, "--press-ink": "0%" },
    ],
    { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
  )
  running.set(el, ring)
  ring.onfinish = () => {
    running.delete(el)
    delete el.dataset.pressed
    el.style.removeProperty("--press-x")
    el.style.removeProperty("--press-y")
  }
}

export function setupPress() {
  if (
    !("registerProperty" in CSS) ||
    !CSS.supports("color", "color-mix(in oklab, red, blue)")
  ) {
    return
  }
  let touch = false

  document.addEventListener(
    "pointerdown",
    (e) => {
      touch = e.pointerType === "touch"
      if (!touch && e.button === 0) press(e.target, e)
    },
    true
  )
  // A finger may only be scrolling, so touch waits for the tap. The keyboard
  // has no position: its ring starts in the middle.
  document.addEventListener(
    "click",
    (e) => {
      if (!e.isTrusted) return
      if (e.detail === 0) press(e.target)
      else if (touch) press(e.target, e)
    },
    true
  )
}
