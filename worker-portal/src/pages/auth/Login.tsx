import { useState, type FormEvent } from "react"
import { Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { Alert, Button, Field, Logo, Text, Icon } from "../../components/ui"
import { supabase } from "../../data/services/supabaseClient"
import { homeFor, useAuth, WEB_URL, type PortalRole } from "../../auth/AuthProvider"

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
    <div className="auth-shell">
      <main className="auth-layout">
        <aside className="auth-story">
          <Logo light />
          <Text as="h1" variant="display">
            Your identity.
            <br />
            Your work.
            <br />
            <span>Your future.</span>
          </Text>
          <Text variant="body-large">A trusted home for your work, your skills, and the possibilities ahead.</Text>
          <div className="auth-story-photo">
            <img src="/images/construction-workers.jpg" alt="A team of construction workers in India" />
          </div>
          <span>
            <Icon name="shield" size={18} /> Built for people who build our nation.
          </span>
        </aside>
        <div className="auth-form-panel">
          <div className="auth-form-inner">
            <Text variant="label" className="eyebrow">WELCOME TO PEHCHAAN</Text>
            <Text as="h2" variant="h1">Good to have you back.</Text>
            <Text variant="body">Login to your worker or contractor workspace.</Text>
            {error && <Alert tone="error">{error}</Alert>}
            <form onSubmit={submit} style={{ display: "grid", gap: "1rem", marginTop: "1rem" }}>
              <Field label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Field label="Password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button type="submit" loading={loading}>Login</Button>
            </form>
            <Text variant="body" className="muted" >
              New to Pehchaan? <a href={`${WEB_URL}/auth?mode=signup&role=WORKER`}>Create an account</a>
            </Text>
          </div>
        </div>
      </main>
    </div>
  )
}
