import { useCallback, useEffect, useState } from "react"
import { Outlet, useNavigate, useLocation } from "react-router-dom"
import { Icon, Logo } from "../components/AppUI"
import { navigation } from "../data/mockData"
import { loadLanguage, saveLanguage, translate, type Language } from "../i18n"
import { useAuth } from "../auth/AuthProvider"
import { webApi } from "../data/services/webApi"
import type { EmploymentDto } from "../data/services/employmentService"
import { identityText, initialsOf } from "../components/shared/IdentityCard"
import { notificationService } from "../data/services/notificationService"
import type { WageRecord } from "../data/services/wageService"
import type { AttendanceDto } from "../data/services/attendanceService"
import type { WorkerSchemeResponse } from "../data/services/schemeService"
import {
  AddSkillForm,
  AttendanceView,
  EmergencyContactForm,
  NotificationsPanel,
  ReceiptView,
  SchemeView,
  SupportView,
} from "../components/worker/WorkerModals"

export type WorkerContextType = {
  setModal: (modal: string | null) => void
  notify: (message: string) => void
  language: string
  t: (text: string) => string
  showReceipt: (record: WageRecord) => void
  showAttendance: (record: AttendanceDto) => void
  showScheme: (scheme: WorkerSchemeResponse) => void
  dataVersion: number
  profile: import("../data/services/workerService").WorkerProfileDto | null
  setProfile: (profile: import("../data/services/workerService").WorkerProfileDto | null) => void
  showEmployment: (employment: EmploymentDto) => void
}

export default function WorkerLayout() {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const location = useLocation()
  const page = navigation.find(n => n.label.replace(/\s+/g, '-').toLowerCase() === decodeURIComponent(location.pathname.split('/').pop() || '').toLowerCase())?.label || "Overview"
  
  const [modal, setModal] = useState<string | null>(null)
  const [toast, setToast] = useState("")
  const [mobileMenu, setMobileMenu] = useState(false)
  const [language, setLanguage] = useState<Language>(loadLanguage)
  const t = (text: string) => translate(language, text)
  const [selectedReceipt, setSelectedReceipt] = useState<WageRecord | null>(null)
  const [selectedAttendance, setSelectedAttendance] = useState<AttendanceDto | null>(null)
  const [selectedScheme, setSelectedScheme] = useState<WorkerSchemeResponse | null>(null)
  // Bumped when something changes data other pages show (e.g. a new skill), so they refetch.
  const [dataVersion, setDataVersion] = useState(0)
  
  const [profile, setProfile] = useState<import("../data/services/workerService").WorkerProfileDto | null>(null)
  const [selectedEmployment, setSelectedEmployment] = useState<EmploymentDto | null>(null)
  const [newRequests, setNewRequests] = useState(0)

  // Badge on "Job requests": customers' requests waiting for an answer.
  useEffect(() => {
    const check = () =>
      webApi<{ status: string }[]>("/api/bookings?scope=active")
        .then((list) => setNewRequests(list.filter((b) => b.status === "REQUESTED").length))
        .catch(() => {})
    check()
    const id = window.setInterval(() => document.visibilityState === "visible" && check(), 20000)
    return () => window.clearInterval(id)
  }, [location.pathname])
  const [notifications, setNotifications] = useState<import("../data/services/notificationService").NotificationResponse[]>([])
  const [loadingNotifications, setLoadingNotifications] = useState(false)
  const [notificationError, setNotificationError] = useState<string | null>(null)

  useEffect(() => {
    import("../data/services/workerService").then(({ WorkerService }) => {
      WorkerService.getProfile()
        .then(setProfile)
        .catch(console.error)
    })

  }, [])

  const loadNotifications = useCallback(() => {
    setLoadingNotifications(true)
    notificationService
      .getMyNotifications()
      .then((res) => {
        setNotifications(res.notifications)
        setNotificationError(null)
      })
      .catch((err) => setNotificationError((err as Error).message))
      .finally(() => setLoadingNotifications(false))
  }, [])

  // Refresh the bell when the page changes and every 30 s while visible.
  useEffect(() => {
    loadNotifications()
    const id = window.setInterval(() => document.visibilityState === "visible" && loadNotifications(), 30000)
    return () => window.clearInterval(id)
  }, [loadNotifications, location.pathname])

  useEffect(() => {
    if (!modal) return
    const previousFocus = document.activeElement as HTMLElement | null
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    dialog?.querySelector<HTMLElement>("button, input, select")?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModal(null)
      if (event.key !== "Tab") return
      const elements = dialog?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input, select, [tabindex="0"]',
      )
      if (!elements?.length) return
      const first = elements[0]
      const last = elements[elements.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = oldOverflow
      previousFocus?.focus()
    }
  }, [modal])

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(""), 4000)
  }

  const go = (next: string) => {
    const path = next === "Overview" ? "/" : `/${next.replace(/\s+/g, '-').toLowerCase()}`
    navigate(path)
    setMobileMenu(false)
  }

  const contextValue: WorkerContextType = {
    setModal,
    notify,
    language,
    t,
    showReceipt: (record) => {
      setSelectedReceipt(record)
      setModal("Payment receipt")
    },
    showAttendance: (record) => {
      setSelectedAttendance(record)
      setModal("Attendance record")
    },
    showScheme: (scheme) => {
      setSelectedScheme(scheme)
      setModal("Scheme details")
    },
    dataVersion,
    profile,
    setProfile,
    showEmployment: (employment) => {
      setSelectedEmployment(employment)
      setModal("Employment details")
    },
  }

  return (
    <div className="app-shell">
      {mobileMenu && (
        <div className="nav-scrim" onClick={() => setMobileMenu(false)} />
      )}
      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <Logo />
        <div className="workspace-label">{t("WORKER WORKSPACE")}</div>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <div key={item.label}>
              {item.group && <div className="nav-group">{t(item.group)}</div>}
              <button
                className={`nav-item ${page === item.label ? "active" : ""}`}
                onClick={() => go(item.label)}
              >
                <Icon name={item.icon} size={19} />
                <span>{t(item.label)}</span>
                {item.label === "Job requests" && newRequests > 0 && (
                  <span className="nav-count live">{newRequests}</span>
                )}
              </button>
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-message">
            <span className="tiny-mark">
              <Icon name="shield" size={23} />
            </span>
            <strong>
              Your work has value.
              <br />
              Your identity has a home.
            </strong>
            <p>
              Built for the people who
              <br />
              build our nation.
            </p>
          </div>
          <button
            className="nav-item"
            onClick={() => setModal("Pehchaan support")}
          >
            <Icon name="help" size={18} /> {t("Help & support")}
          </button>
          <button
            className="sidebar-profile"
            title="Log out"
            onClick={async () => {
              await signOut()
              window.location.replace(`${import.meta.env.BASE_URL}login`)
            }}
          >
            <span className="avatar-initials" style={{ width: 34, height: 34, fontSize: 12 }} aria-hidden="true">{initialsOf(profile?.name)}</span>
            <span>
              <strong>{profile?.name || "Worker"}</strong>
              <small>{t("Worker account")}</small>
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
            <span>{t("My workspace")}</span>
            <Icon name="chevron" size={13} />
            <strong>{t(page)}</strong>
          </div>
          <div className="header-actions">
            <button
              className="language-button"
              onClick={() => setModal("Choose your language")}
            >
              <Icon name="globe" size={17} />
              {language}
              <span className="down-chevron">⌄</span>
            </button>
            <span className="header-separator" />
            <button
              className="notification-button icon-button"
              aria-label="Notifications"
              onClick={() => setModal("Notifications")}
            >
              <Icon name="bell" size={20} />
              {notifications.some(n => !n.isRead) && <i />}
            </button>
            <button
              className="header-avatar"
              aria-label="Your profile"
              onClick={() => go("My identity")}
            >
              <span className="avatar-initials" style={{ width: 34, height: 34, fontSize: 12 }}>{initialsOf(profile?.name)}</span>
            </button>
          </div>
        </header>
        <main className="page-content">
          <Outlet context={contextValue} />
          <footer className="footer">
            <span>
              <Icon name="shield" size={13} /> Your data is safe. Your identity
              is yours.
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
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close icon-button"
              aria-label="Close dialog"
              onClick={() => setModal(null)}
            >
              <Icon name="close" />
            </button>
            <span className="modal-symbol">
              <Icon
                name={
                  modal.includes("Notifications")
                    ? "bell"
                    : modal.includes("support")
                      ? "help"
                      : "shield"
                }
                size={25}
              />
            </span>
            <h2 id="modal-title">{modal}</h2>
            {modal === "Choose your language" ? (
              <>
                <p>Select your preferred workspace language.</p>
                {["English", "हिन्दी"].map((lang) => (
                  <button
                    className="language-option"
                    key={lang}
                    onClick={() => {
                      setLanguage(lang as Language)
                      saveLanguage(lang as Language)
                      setModal(null)
                      notify(
                        lang === "English"
                          ? "English selected."
                          : "हिन्दी चुनी गई।",
                      )
                    }}
                  >
                    {lang}
                    {language === lang && <Icon name="check" size={17} />}
                  </button>
                ))}
                <p className="form-hint">
                  Navigation and your main pages switch to Hindi. Your choice is remembered on this device.
                </p>
              </>
            ) : modal === "Share your Pehchaan" ? (
              <>
                <p>
                  Share your verified identity details with a contractor or
                  employer you trust.
                </p>
                <div className="share-preview">
                  <Icon name="identity" size={25} />
                  <div>
                    <strong>{profile?.name}</strong>
                    <p>{profile?.pehchaanId ?? "Verification pending"}</p>
                  </div>
                </div>
                <button
                  className="primary-button full-width"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        identityText(profile),
                      )
                      notify("Your identity details have been copied.")
                      setModal(null)
                    } catch {
                      notify(
                        "Clipboard unavailable. Download your ID to share it instead.",
                      )
                    }
                  }}
                >
                  <Icon name="share" size={17} /> Copy identity details
                </button>
                <p className="form-hint">
                  Your documents and mobile number are never included.
                </p>
              </>
            ) : modal === "Complete your profile" ? (
              <EmergencyContactForm
                profile={profile}
                notify={notify}
                onSaved={(p) => {
                  setProfile(p)
                  setModal(null)
                }}
              />
            ) : modal === "Edit profile" ? (
              <>
                <p>Update your personal information.</p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const form = e.currentTarget
                    const data = {
                      name: (form.elements.namedItem("profile-name") as HTMLInputElement).value,
                      dob: (form.elements.namedItem("profile-dob") as HTMLInputElement).value || null,
                      gender: (form.elements.namedItem("profile-gender") as HTMLSelectElement).value || null,
                      phone: (form.elements.namedItem("profile-phone") as HTMLInputElement).value || null,
                      email: (form.elements.namedItem("profile-email") as HTMLInputElement).value || null,
                      address: (form.elements.namedItem("profile-address") as HTMLInputElement).value || null,
                      city: (form.elements.namedItem("profile-city") as HTMLInputElement).value || null,
                      state: (form.elements.namedItem("profile-state") as HTMLInputElement).value || null,
                      postal: (form.elements.namedItem("profile-postal") as HTMLInputElement).value || null
                    }
                    try {
                      const { WorkerService } = await import("../data/services/workerService")
                      const updated = await WorkerService.updateProfile(data)
                      setProfile(updated)
                      notify("Profile updated successfully.")
                      setModal(null)
                    } catch (err) {
                      notify("Failed to update profile.")
                      console.error(err)
                    }
                  }}
                >
                  <label className="field-label" htmlFor="profile-name">
                    Full name
                  </label>
                  <input
                    id="profile-name"
                    name="profile-name"
                    placeholder="Full name"
                    defaultValue={profile?.name}
                    required
                  />
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label className="field-label" htmlFor="profile-dob">Date of birth</label>
                      <input id="profile-dob" name="profile-dob" type="date" defaultValue={profile?.dob} />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="profile-gender">Gender</label>
                      <select id="profile-gender" name="profile-gender" defaultValue={profile?.gender || ""}>
                        <option value="">Select</option>
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label className="field-label" htmlFor="profile-phone">Mobile number</label>
                      <input id="profile-phone" name="profile-phone" type="tel" pattern="[0-9]{10}" placeholder="10 digits" defaultValue={profile?.phone} />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="profile-email">Email</label>
                      <input id="profile-email" name="profile-email" type="email" placeholder="Email" defaultValue={profile?.email} />
                    </div>
                  </div>

                  <label className="field-label" htmlFor="profile-address">Address</label>
                  <input id="profile-address" name="profile-address" placeholder="Address" defaultValue={profile?.address} />

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                    <div>
                      <label className="field-label" htmlFor="profile-city">City</label>
                      <input id="profile-city" name="profile-city" placeholder="City" defaultValue={profile?.city} />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="profile-state">State</label>
                      <input id="profile-state" name="profile-state" placeholder="State" defaultValue={profile?.state} />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="profile-postal">PIN Code</label>
                      <input id="profile-postal" name="profile-postal" placeholder="PIN" defaultValue={profile?.postal} />
                    </div>
                  </div>

                  <button className="primary-button full-width" style={{ marginTop: '16px' }}>
                    Save changes
                    <Icon name="check" size={17} />
                  </button>
                </form>
              </>
            ) : modal === "Add a skill" ? (
              <AddSkillForm
                notify={notify}
                onAdded={() => {
                  setModal(null)
                  setDataVersion((v) => v + 1)
                }}
              />
            ) : modal === "Pehchaan support" ? (
              <SupportView />
            ) : modal === "Notifications" ? (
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
                  setModal(null)
                  if (n.actionUrl) navigate(n.actionUrl)
                }}
              />
            ) : modal === "Payment receipt" && selectedReceipt ? (
              <ReceiptView record={selectedReceipt} workerName={profile?.name} />
            ) : modal === "Attendance record" && selectedAttendance ? (
              <AttendanceView record={selectedAttendance} />
            ) : modal.includes("Employment details") ? (
              <>
                <p>Employment record at {selectedEmployment?.projectName}</p>
                <div className="info-list">
                  <div>
                    <span>Employer</span>
                    <strong>{selectedEmployment?.contractorName}</strong>
                  </div>
                  <div>
                    <span>Role</span>
                    <strong>{selectedEmployment?.role}</strong>
                  </div>
                  <div>
                    <span>Wage</span>
                    <strong>
                      {selectedEmployment?.wageAmount
                        ? `₹${selectedEmployment.wageAmount} / ${(selectedEmployment.wageType || "day").toLowerCase()}`
                        : "Not set"}
                    </strong>
                  </div>
                  <div>
                    <span>Location</span>
                    <strong>{selectedEmployment?.location || "—"}</strong>
                  </div>
                  <div>
                    <span>Started on</span>
                    <strong>
                      {selectedEmployment?.startDate
                        ? new Date(selectedEmployment.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                        : "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong>{selectedEmployment?.status}</strong>
                  </div>
                </div>
              </>
            ) : modal === "Scheme details" && selectedScheme ? (
              <SchemeView scheme={selectedScheme} />
            ) : (
              <p className="muted">Nothing to show here.</p>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
