import { useNavigate } from "react-router-dom"

import { clearAuthSession } from "@/lib/auth.ts"
import { queryClient } from "@/lib/query-client.ts"

export function useLogout() {
  const navigate = useNavigate()
  return () => {
    clearAuthSession()
    queryClient.setQueryData(["auth", "session"], null)
    navigate("/login", { replace: true })
  }
}
