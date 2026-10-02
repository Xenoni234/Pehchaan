import type { ReactNode } from "react"
import { Navigate, useLocation } from "react-router-dom"
import { homeFor, useAuth, WEB_URL, type PortalRole } from "./AuthProvider"

export function RequireRole({ role, children }: { role: PortalRole; children: ReactNode }) {
  const { session, role: current, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="auth-shell" style={{ display: "grid", placeItems: "center", minHeight: "100vh" }}>
        <span className="spinner" aria-label="Loading" />
      </div>
    )
  }
  if (!session) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  }
  if (current !== role) {
    // Customers, builders and admins use the main web app.
    if (current !== "WORKER" && current !== "CONTRACTOR") {
      window.location.replace(WEB_URL)
      return null
    }
    return <Navigate to={homeFor(current)} replace />
  }
  return <>{children}</>
}
