import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import type { Session } from "@supabase/supabase-js"
import { supabase } from "../data/services/supabaseClient"

export type PortalRole = "WORKER" | "CONTRACTOR" | "CUSTOMER" | "BUILDER" | "ADMIN"

type AuthState = {
  session: Session | null
  role: PortalRole | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

// The role is set server-side in Supabase app_metadata (users can't edit it), so it is safe for routing.
// The Spring API still checks the role in the `users` table on every request.
function roleOf(session: Session | null): PortalRole | null {
  return (session?.user?.app_metadata?.role as PortalRole | undefined) ?? null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const value: AuthState = {
    session,
    role: roleOf(session),
    loading,
    signOut: async () => {
      await supabase.auth.signOut()
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}

export const WEB_URL = import.meta.env.VITE_WEB_URL || "http://localhost:3000"

export function homeFor(role: PortalRole | null) {
  return role === "CONTRACTOR" ? "/contractor" : "/"
}
