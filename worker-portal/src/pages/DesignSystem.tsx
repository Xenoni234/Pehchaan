import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Icon, Badge } from "../components/AppUI"
import { IdentityCard } from "../components/shared/IdentityCard"
import { sections } from "../data/mockData"

export default function DesignSystem() {
  const [librarySection, setLibrarySection] = useState(sections[0])
  const [authStep, setAuthStep] = useState(0)
  // we would use a toast function, but let's just use alert for design system
  const notify = (msg: string) => alert(msg)
  const navigate = useNavigate()
  const go = (next: string) => {
    navigate(`/${next.replace(/\s+/g, '-').toLowerCase()}`)
  }

  // A mock setModal for preview purposes
  const setModal = (modal: string | null) => {
    if (modal) alert(`Opened modal: ${modal}`)
  }

  return (
    <div className="app-shell" style={{ display: 'block' }}>
      <div className="app-main" style={{ marginLeft: 0 }}>
        <main className="page-content">
          <div className="welcome-row">
            <div>
              <span className="eyebrow">PEHCHAAN DESIGN SYSTEM</span>
              <h1>Designed for dignity.</h1>
              <p>
                A shared foundation for a trustworthy, accessible livelihood
                platform.
              </p>
            </div>
          </div>
          <div className="library-tabs">
            {sections.map((s) => (
              <button
                className={s === librarySection ? "selected" : ""}
                key={s}
                onClick={() => setLibrarySection(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <section className="panel library-content">
            <h2>{librarySection}</h2>
            {librarySection === sections[0] ? (
              <>
                <p>
                  Warm, grounded and human. Clear contrast, spacious layouts and
                  purposeful color.
                </p>
                <div className="swatch-grid">
                  {["Ink", "Terracotta", "Ivory", "Success"].map((s) => (
                    <div key={s}>
                      <div className={`swatch ${s.toLowerCase()}`} />
                      <strong>{s}</strong>
                    </div>
                  ))}
                </div>
                <h1>Your identity. Your work. Your future.</h1>
                <h2>Readable, confident headings</h2>
                <p>
                  DM Sans · Clear body copy for every level of digital literacy.
                </p>
              </>
            ) : librarySection === sections[1] ? (
              <>
                <p>
                  Consistent actions, status indicators and modular identity
                  patterns.
                </p>
                <div className="component-examples">
                  <button
                    className="primary-button"
                    onClick={() => notify("Primary action selected")}
                  >
                    Primary action
                    <Icon name="arrow" size={16} />
                  </button>
                  <button
                    className="secondary-button"
                    onClick={() => notify("Secondary action selected")}
                  >
                    Secondary action
                  </button>
                  <Badge>Verified</Badge>
                  <Badge neutral>Pending review</Badge>
                </div>
                <div className="identity-example">
                  <IdentityCard />
                </div>
              </>
            ) : librarySection === sections[3] ? (
              <>
                <p>
                  Mobile-first identification with a straightforward OTP sign-in
                  flow for all three roles.
                </p>
                <button
                  className="primary-button"
                  onClick={() => {
                    setAuthStep(0)
                    setModal("Sign in to Pehchaan")
                  }}
                >
                  Preview authentication
                  <Icon name="arrow" size={16} />
                </button>
              </>
            ) : librarySection === sections[4] ? (
              <>
                <p>
                  Identity, employment, attendance, payments, skills, documents and
                  welfare — one connected worker workspace.
                </p>
                <button className="primary-button" onClick={() => navigate("/")}>
                  Open worker workspace
                  <Icon name="arrow" size={16} />
                </button>
              </>
            ) : librarySection === sections[5] || librarySection === sections[6] ? (
              <>
                <p>
                  {librarySection === sections[5]
                    ? "Contractor workspace: worker roster, site attendance, wage approvals and skills verification."
                    : "Administrator workspace: identity verification, welfare access, worker records and reporting."}
                </p>
                <Badge neutral>Planned · next phase</Badge>
                <p>
                  These role-specific workspaces are scoped for future
                  implementation.
                </p>
              </>
            ) : librarySection === sections[7] ? (
              <>
                <p>
                  Desktop: persistent navigation and two-column content. Tablet:
                  flexible cards. Mobile: collapsible navigation and a single
                  reading column.
                </p>
                <p>Resize the preview to explore the responsive worker screens.</p>
              </>
            ) : librarySection === sections[8] ? (
              <>
                <p>
                  Explore working navigation, ID download and sharing, profile
                  completion, document uploads and opportunity registration.
                </p>
                <button className="primary-button" onClick={() => navigate("/")}>
                  Start prototype
                  <Icon name="arrow" size={16} />
                </button>
              </>
            ) : (
              <>
                <h3>Identity first. Action second.</h3>
                <p>
                  Reusable patterns: workspace shell, summary metrics, identity
                  card, verified record lists, empty states and guided forms.
                </p>
                <div className="identity-example">
                  <IdentityCard />
                </div>
              </>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
