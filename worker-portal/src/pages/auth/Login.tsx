import { useState, type FormEvent } from "react"
import { Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { supabase } from "../../data/services/supabaseClient"
import { homeFor, useAuth, WEB_URL, type PortalRole } from "../../auth/AuthProvider"
import "../../auth/auth.css"

export default function Login() {
  const { session, role } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  if (session && (role === "WORKER" || role === "CONTRACTOR")) {
    return <Navigate to={homeFor(role)} replace />
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setLoading(false)
    if (signInError) {
      setError("Incorrect email or password.")
      return
    }
    const signedInRole = data.user.app_metadata?.role as PortalRole | undefined
    if (signedInRole !== "WORKER" && signedInRole !== "CONTRACTOR") {
      await supabase.auth.signOut()
      setError("The portal is for workers and contractors. Customers, builders and admins use the Pehchaan web app.")
      return
    }
    const next = params.get("next")
    navigate(next && next.startsWith("/") && !next.startsWith("//") ? next : homeFor(signedInRole), { replace: true })
  }

  return (
    <div className="pa-shell">
      <aside className="pa-story">
        <a className="pa-logo" href={WEB_URL || "/"} style={{ color: "white", textDecoration: "none" }}>
          <span className="pa-logo-mark" aria-hidden>
            <svg viewBox="0 0 32 32" fill="none" width="22" height="22">
              <path d="M7 26V14a9 9 0 0 1 18 0v12M12 25V14a4 4 0 0 1 8 0v12M16 16v10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M3 19v-5a13 13 0 0 1 26 0v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
          Pehchaan
        </a>
        <div>
          <h1>
            Your identity.
            <br />
            Your work. <span>Your future.</span>
          </h1>
          <p>A trusted home for your work record, wages, skills and the welfare schemes meant for you.</p>
        </div>
        <span className="pa-badge">🛡️ Built for people who build our nation.</span>
      </aside>

      <main className="pa-panel">
        <div className="pa-card">
          <span className="pa-eyebrow">PEHCHAAN PORTAL</span>
          <h2>Good to have you back.</h2>
          <p>Log in to your worker or contractor workspace.</p>

          {error && <div className="pa-error" role="alert">{error}</div>}

          <form className="pa-form" onSubmit={submit}>
            <div>
              <label className="pa-label" htmlFor="pa-email">Email</label>
              <input id="pa-email" className="pa-input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="pa-label" htmlFor="pa-password">Password</label>
              <input id="pa-password" className="pa-input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button className="pa-button" type="submit" disabled={loading}>
              {loading ? "Logging in…" : "Log in"}
            </button>
          </form>

          <div className="pa-divider" />
          <p className="pa-foot">
            New to Pehchaan? <a href={`${WEB_URL}/auth?mode=signup&role=WORKER`}>Create an account</a>
            <br />
            Customer, builder or admin? <a href={`${WEB_URL}/auth`}>Go to the main app</a>
          </p>
        </div>
      </main>
    </div>
  )
}
