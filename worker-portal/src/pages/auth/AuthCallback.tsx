import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Alert } from "../../components/ui"
import { supabase } from "../../data/services/supabaseClient"
import { homeFor, type PortalRole } from "../../auth/AuthProvider"

// Receives a session handed over from the Pehchaan web app (tokens in the URL fragment).
export default function AuthCallback() {
  const navigate = useNavigate()
  const [error, setError] = useState("")

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    const access_token = params.get("access_token")
    const refresh_token = params.get("refresh_token")
    // Remove the tokens from the address bar and history straight away.
    window.history.replaceState(null, "", window.location.pathname)
    if (!access_token || !refresh_token) {
      navigate("/login", { replace: true })
      return
    }
    supabase.auth.setSession({ access_token, refresh_token }).then(({ data, error: sessionError }) => {
      if (sessionError || !data.session) {
        setError("That sign-in link has expired. Please log in again.")
        return
      }
      navigate(homeFor(data.user?.app_metadata?.role as PortalRole), { replace: true })
    })
  }, [navigate])

  return (
    <div className="auth-shell" style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: "1rem" }}>
      {error ? (
        <div style={{ maxWidth: 420 }}>
          <Alert tone="error">{error}</Alert>
          <p style={{ marginTop: "1rem" }}><a href="/login">Go to login</a></p>
        </div>
      ) : (
        <span className="spinner" aria-label="Signing you in" />
      )}
    </div>
  )
}
