import { useEffect, useSyncExternalStore } from "react"

/*
 * The name of the thing a page is about, such as an employee. Only the page
 * itself knows it; the breadcrumbs above it show it.
 */
let current: string | undefined
const listeners = new Set<() => void>()

function change(name?: string) {
  current = name
  listeners.forEach((listener) => listener())
}

export function useNamePage(name?: string) {
  useEffect(() => {
    change(name)
    return () => change(undefined)
  }, [name])
}

export const usePageName = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current
  )
