import { useCallback, useEffect, useState } from "react"
import { Outlet, useNavigate, useLocation } from "react-router-dom"
import { Icon, Logo } from "../components/AppUI"
import { contractorNavigation } from "../data/mockData"
import { contractorService, ContractorProfileResponse } from "../data/services/contractorService"
import { useAuth } from "../auth/AuthProvider"
import { notificationService, type NotificationResponse } from "../data/services/notificationService"
import { NotificationsPanel } from "../components/worker/WorkerModals"
import { initialsOf } from "../components/shared/IdentityCard"

export type ContractorContextType = {
  notify: (message: string) => void
  profile: ContractorProfileResponse | null
  setProfile: (profile: ContractorProfileResponse | null) => void
}

export default function ContractorLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  
  // The section is the first segment after /contractor, so detail pages (e.g. /contractor/jobs/123) keep their nav item.
  const section = decodeURIComponent(location.pathname.split("/contractor")[1]?.split("/")[1] || "").toLowerCase()
  const page = contractorNavigation.find((n) => n.label.replace(/\s+/g, "-").toLowerCase() === section)?.label || "Overview"
  
  const { signOut } = useAuth()
  const [toast, setToast] = useState("")
  const [mobileMenu, setMobileMenu] = useState(false)
  const [profile, setProfile] = useState<ContractorProfileResponse | null>(null)

  useEffect(() => {
    contractorService.getMyProfile()
      .then(setProfile)
      .catch(console.error)
  }, [])

  const [bellOpen, setBellOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationResponse[]>([])
  const [notificationError, setNotificationError] = useState<string | null>(null)
  const [loadingNotifications, setLoadingNotifications] = useState(false)
  const loadNotifications = useCallback(() => {
    setLoadingNotifications(true)
    notificationService
      .getMyNotifications()
      .then((r) => {
        setNotifications(r.notifications)
        setNotificationError(null)
      })
      .catch((err) => setNotificationError((err as Error).message))
      .finally(() => setLoadingNotifications(false))
  }, [])
  useEffect(() => {
    loadNotifications()
    const id = window.setInterval(() => document.visibilityState === "visible" && loadNotifications(), 30000)
    return () => window.clearInterval(id)
  }, [loadNotifications, location.pathname])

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
          <button
            className="sidebar-profile"
            title="Log out"
            onClick={async () => {
              await signOut()
              window.location.replace(`${import.meta.env.BASE_URL}login`)
            }}
          >
            <span style={{ paddingLeft: '8px' }}>
              <strong>{profile?.companyName || "Contractor"}</strong>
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
            <button className="notification-button icon-button" aria-label="Notifications" onClick={() => setBellOpen(true)}>
              <Icon name="bell" size={20} />
              {notifications.some((n) => !n.isRead) && <i />}
            </button>
            <button className="header-avatar" aria-label="Company profile" onClick={() => go("Profile")}>
              <span className="avatar-initials" style={{ width: 34, height: 34, fontSize: 12 }}>{initialsOf(profile?.companyName)}</span>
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
              <span>© {new Date().getFullYear()} Pehchaan</span>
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
      {bellOpen && (
        <div className="modal-backdrop" onClick={() => setBellOpen(false)}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="bell-title" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close icon-button" aria-label="Close" onClick={() => setBellOpen(false)}>
              <Icon name="close" />
            </button>
            <h2 id="bell-title">Notifications</h2>
            <NotificationsPanel
              items={notifications}
              loading={loadingNotifications}
              error={notificationError}
              onMarkAll={async () => {
                await notificationService.markAllRead().catch(() => {})
                loadNotifications()
              }}
              onOpen={async (n) => {
                if (!n.isRead) await notificationService.markRead(n.id).catch(() => {})
                loadNotifications()
                setBellOpen(false)
                if (n.actionUrl) navigate(n.actionUrl)
              }}
            />
          </section>
        </div>
      )}
    </div>
  )
}
