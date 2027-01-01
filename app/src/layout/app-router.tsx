import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { Router, UNSAFE_createBrowserHistory } from "react-router-dom"

import { flowToPage } from "@/lib/page-flow"

/**
 * React Router's BrowserRouter, except that every click, and the browser's back
 * and forward, flows into the next page. Redirects change it directly.
 */
export function AppRouter({ children }: { children: ReactNode }) {
  const [history] = useState(() =>
    UNSAFE_createBrowserHistory({ v5Compat: true })
  )
  const [state, setState] = useState({
    action: history.action,
    location: history.location,
  })
  const shown = useRef(state.location.pathname)

  useLayoutEffect(
    () =>
      history.listen(({ action, location }) => {
        // Reads the history again: a redirect may have come in between
        const show = () => {
          shown.current = history.location.pathname
          setState({ action: history.action, location: history.location })
        }
        if (action === "REPLACE") show()
        else {
          flowToPage(shown.current, location.pathname, () => flushSync(show))
        }
      }),
    [history]
  )

  return (
    <Router
      location={state.location}
      navigationType={state.action}
      navigator={history}
    >
      {children}
    </Router>
  )
}
