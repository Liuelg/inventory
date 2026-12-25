import { useQuery } from "@tanstack/react-query"

import {
  fetchCurrentUser,
  getAuthToken,
  getStoredUser,
  type AuthUser,
} from "@/lib/auth"

export function useAuthSession() {
  return useQuery<AuthUser | null>({
    queryKey: ["auth", "session"],
    queryFn: async () => {
      if (!getAuthToken()) {
        return null
      }

      try {
        return await fetchCurrentUser()
      } catch {
        // Offline or server trouble: stay signed in with what we know. The
        // API still checks the token on every request.
        return getStoredUser()
      }
    },
    initialData: () => {
      if (!getAuthToken()) {
        return null
      }

      return getStoredUser()
    },
    retry: false,
  })
}
