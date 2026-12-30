import { MutationCache, QueryClient } from "@tanstack/react-query"
import { showDone, showRefused } from "@/lib/notice"

let timer: ReturnType<typeof setTimeout> | undefined

/*
 * What a mutation can say about itself in `meta`:
 * - `quiet: true`: it saves nothing the user asked for, so no "Done"
 * - `refused: "..."`: the title to show when it fails. For actions with no form
 *   left on the screen; forms show the reason themselves.
 */
const mutationCache = new MutationCache({
  onSuccess: (_data, _variables, _result, mutation) => {
    if (mutation.meta?.quiet) return
    // Some forms save in several steps: one tick, after the last
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!mutationCache.find({ status: "pending" })) showDone()
    }, 200)
  },
  onError: (error, _variables, _result, mutation) => {
    clearTimeout(timer)
    const title = mutation.meta?.refused
    if (typeof title === "string") showRefused(title, error.message)
  },
})

export const queryClient = new QueryClient({ mutationCache })
