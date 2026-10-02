import { useEffect, useState } from "react"
import { Outlet, useNavigate, useLocation } from "react-router-dom"
import { Icon, Logo } from "../components/AppUI"
import { contractorNavigation } from "../data/mockData"
import { contractorService, ContractorProfileResponse } from "../data/services/contractorService"
import { useAuth, WEB_URL } from "../auth/AuthProvider"

export type ContractorContextType = {
  notify: (message: string) => void
  profile: ContractorProfileResponse | null
  setProfile: (profile: ContractorProfileResponse | null) => void
}

export default function ContractorLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  
  // If we are at /contractor, default to Overview. Otherwise extract page from URL.
  const routeEnd = location.pathname.split('/').pop()?.toLowerCase() || ""
  const page = routeEnd === "contractor" 
    ? "Overview" 
    : contractorNavigation.find(n => n.label.replace(/\s+/g, '-').toLowerCase() === routeEnd)?.label || "Overview"
  
  const { signOut } = useAuth()
  const [toast, setToast] = useState("")
  const [mobileMenu, setMobileMenu] = useState(false)
  const [profile, setProfile] = useState<ContractorProfileResponse | null>(null)

  useEffect(() => {
    contractorService.getMyProfile()
      .then(setProfile)
      .catch(console.error)
  }, [])

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(""), 4000)
  }

  const go = (next: string) => {
    const path = next === "Overview" ? "/contractor" : `/contractor/${next.replace(/\s+/g, '-').toLowerCase()}`
    navigate(path)
    setMobileMenu(false)
  }

  const contextValue: ContractorContextType = {
    notify,
    profile,
    setProfile
  }

  return (
    <div className="app-shell">
      {mobileMenu && (
        <div className="nav-scrim" onClick={() => setMobileMenu(false)} />
      )}
      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <Logo />
        <div className="workspace-label">CONTRACTOR WORKSPACE</div>
        <nav aria-label="Main navigation">
          {contractorNavigation.map((item) => (
            <div key={item.label}>
              {item.group && <div className="nav-group">{item.group}</div>}
              <button
                className={`nav-item ${page === item.label ? "active" : ""}`}
                onClick={() => go(item.label)}
              >
                <Icon name={item.icon} size={19} />
                <span>{item.label}</span>
              </button>
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a className="nav-item" href={WEB_URL + "/contractor"}>
            <Icon name="arrow" size={18} /> Builder hire requests
          </a>
          <button
            className="sidebar-profile"
            title="Log out"
            onClick={async () => {
              await signOut()
              navigate("/login", { replace: true })
            }}
          >
            <span style={{ paddingLeft: '8px' }}>
              <strong>{profile?.companyName || "Contractor Name"}</strong>
              <small>Contractor account</small>
            </span>
            <Icon name="logout" size={17} />
          </button>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-toggle icon-button"
              aria-label="Open navigation"
              onClick={() => setMobileMenu(true)}
            >
              <Icon name="menu" />
            </button>
            <span>My workspace</span>
            <Icon name="chevron" size={13} />
            <strong>{page}</strong>
          </div>
          <div className="header-actions">
            <button
              className="header-avatar"
              aria-label="Your profile"
              onClick={() => go("Profile")}
            >
              <div style={{width: 32, height: 32, borderRadius: '50%', background: '#ccc', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Icon name="identity" size={16} />
              </div>
            </button>
          </div>
        </header>
        <main className="page-content">
          <Outlet context={contextValue} />
          <footer className="footer">
            <span>
              <Icon name="shield" size={13} /> Powered by Pehchaan
            </span>
            <div>
              <span>© 2025 Pehchaan</span>
            </div>
          </footer>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <Icon name="check" size={18} />
          {toast}
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
