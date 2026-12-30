import { useState } from "react"

type View = Record<string, string>
// "usr" is what a link passed along, to open a list already filtered
type Saved = { view?: View; usr?: { view?: View } | null } | null

/**
 * State of a list (search, filters, sorting, page) that is still there after
 * going back to it or reloading. It is kept with the browser's history entry
 * and not in the address: people search for names and phone numbers, and
 * addresses end up in server logs.
 */
export function useViewState(key: string, initial: string) {
  const [value, setValue] = useState(() => {
    const state = window.history.state as Saved
    return state?.view?.[key] ?? state?.usr?.view?.[key] ?? initial
  })
  const change = (next: string) => {
    setValue(next)
    const state = window.history.state as Saved
    window.history.replaceState(
      { ...state, view: { ...state?.view, [key]: next } },
      ""
    )
  }
  return [value, change] as const
}
