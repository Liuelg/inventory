/* What came of an action whose form or question has already closed */

export type Notice = { id: number } & (
  | { kind: "done" }
  | { kind: "refused"; title: string; reason: string }
)

let current: Notice | null = null
let lastId = 0
const listeners = new Set<() => void>()

function show(notice: Notice | null) {
  current = notice
  listeners.forEach((listener) => listener())
}

/** A short "Done" tick that goes away by itself */
export const showDone = () => show({ id: ++lastId, kind: "done" })

/** Stays until it is closed: nothing was changed, and that must not be missed */
export const showRefused = (title: string, reason: string) =>
  show({ id: ++lastId, kind: "refused", title, reason })

export function closeNotice(id: number) {
  if (current?.id === id) show(null)
}

export const currentNotice = () => current

export function onNotice(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
