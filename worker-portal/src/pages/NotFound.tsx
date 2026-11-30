import { Link } from "react-router-dom"
import "../auth/auth.css"

export default function NotFound() {
  return (
    <div className="pa-center">
      <div className="pa-card">
        <span className="pa-eyebrow">PAGE NOT FOUND</span>
        <h2>We couldn't find that page.</h2>
        <p>The link may be old, or the page may have moved.</p>
        <Link className="pa-button" to="/" style={{ textDecoration: "none" }}>
          Go to my workspace
        </Link>
      </div>
    </div>
  )
}
