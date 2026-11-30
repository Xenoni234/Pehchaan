import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { supabase } from "../../data/services/supabaseClient"
import { homeFor, type PortalRole } from "../../auth/AuthProvider"
import "../../auth/auth.css"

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
    <div className="pa-center">
      {error ? (
        <div className="pa-card">
          <div className="pa-error" role="alert">{error}</div>
          <Link className="pa-button" to="/login" style={{ textDecoration: "none" }}>Go to login</Link>
        </div>
      ) : (
        <div>
          <div className="pa-spinner" aria-hidden />
          <p>Signing you in…</p>
        </div>
      )}
    </div>
  )
}
