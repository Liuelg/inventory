import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useLocation, useNavigationType } from "react-router-dom"

import { stretchAtEnds } from "@/lib/overscroll"
import { directionOf, isFlowing, type Direction } from "@/lib/page-flow"

/** Must match the selector of the "section-enter" animation in index.css */
const SECTIONS =
  ".page-enter > * > *:not(.stagger), .page-enter .stagger > *:not(.stagger)"

/** Sections below the screen wait, and glide in when scrolled to. */
function flowSections(area: HTMLElement) {
  const seen = new WeakSet<Element>()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        target.setAttribute("data-flow-in", "now")
        observer.unobserve(target)
      }
    },
    { root: area, rootMargin: "0px 0px -24px" }
  )
  const check = () => {
    const bottom = area.getBoundingClientRect().bottom - 24
    for (const section of area.querySelectorAll(SECTIONS)) {
      if (seen.has(section)) continue
      seen.add(section)
      if (section.getBoundingClientRect().top < bottom) continue
      section.setAttribute("data-flow-in", "waiting")
      observer.observe(section)
    }
  }
  check()
  // Sections that arrive later, with their data
  const changes = new MutationObserver(check)
  changes.observe(area, { childList: true, subtree: true })
  return () => {
    changes.disconnect()
    observer.disconnect()
  }
}

type Page = { path: string; direction: Direction; flowing: boolean }

/** The scrolling page area. Its motion is in index.css and lib/page-flow.ts. */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname, key } = useLocation()
  const navigation = useNavigationType()
  const area = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const positions = useRef(new Map<string, number>())
  const [page, setPage] = useState<Page>({
    path: pathname,
    direction: "across",
    flowing: false,
  })
  if (page.path !== pathname) {
    setPage({
      path: pathname,
      direction: directionOf(page.path, pathname),
      flowing: isFlowing(),
    })
  }

  // A new page starts at the top; back and forward return to where it was
  useLayoutEffect(() => {
    const saved = navigation === "POP" ? positions.current.get(key) : 0
    area.current?.scrollTo(0, saved ?? 0)
  }, [pathname, key, navigation])

  useLayoutEffect(() => {
    if (area.current) return flowSections(area.current)
  }, [pathname])

  useLayoutEffect(() => {
    if (area.current && sheet.current) {
      return stretchAtEnds(area.current, sheet.current)
    }
  }, [pathname])

  return (
    <div
      ref={area}
      onScroll={(e) => {
        if (e.target !== e.currentTarget) return
        positions.current.set(key, e.currentTarget.scrollTop)
      }}
      className="app-content relative flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto"
    >
      <div
        key={pathname}
        ref={sheet}
        data-direction={page.direction}
        data-flowing={page.flowing}
        className="page-enter @container mx-auto w-full max-w-[1440px] px-4 py-6 max-md:py-4 max-md:has-[.phone-fill]:flex max-md:has-[.phone-fill]:min-h-0 max-md:has-[.phone-fill]:flex-1 max-md:has-[.phone-fill]:flex-col sm:px-6 md:has-[.page-fill]:flex md:has-[.page-fill]:min-h-0 md:has-[.page-fill]:flex-1 md:has-[.page-fill]:flex-col lg:px-8"
      >
        {children}
      </div>
    </div>
  )
}
