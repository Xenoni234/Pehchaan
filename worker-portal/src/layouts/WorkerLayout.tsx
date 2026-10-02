import { useEffect, useState } from "react"
import { Outlet, useNavigate, useLocation } from "react-router-dom"
import { Icon, Logo } from "../components/AppUI"
import { navigation, portrait } from "../data/mockData"
import { useAuth, WEB_URL } from "../auth/AuthProvider"

export type WorkerContextType = {
  setModal: (modal: string | null) => void
  notify: (message: string) => void
  language: string
  emergencyContact: { name: string; phone: string } | null
  setEmergencyContact: (contact: { name: string; phone: string } | null) => void
  documents: string[]
  setDocuments: (docs: string[]) => void
  profile: import("../data/services/workerService").WorkerProfileDto | null
  setProfile: (profile: import("../data/services/workerService").WorkerProfileDto | null) => void
}

export default function WorkerLayout() {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const location = useLocation()
  const page = navigation.find(n => n.label.replace(/\s+/g, '').toLowerCase() === location.pathname.split('/').pop()?.toLowerCase())?.label || "Overview"
  
  const [modal, setModal] = useState<string | null>(null)
  const [toast, setToast] = useState("")
  const [mobileMenu, setMobileMenu] = useState(false)
  const [language, setLanguage] = useState("English")
  const [role, setRole] = useState("Worker")
  const [authStep, setAuthStep] = useState(0)
  const [phone, setPhone] = useState("")
  const [otp, setOtp] = useState("")
  const [documents, setDocuments] = useState([
    "Aadhaar card",
    "Bank passbook",
    "BOCW registration",
  ])
  const [emergencyContact, setEmergencyContact] = useState<{
    name: string
    phone: string
  } | null>(null)
  
  const [profile, setProfile] = useState<import("../data/services/workerService").WorkerProfileDto | null>(null)
  const [notifications, setNotifications] = useState<import("../data/services/notificationService").NotificationResponse[]>([])
  const [loadingNotifications, setLoadingNotifications] = useState(false)
  const [notificationError, setNotificationError] = useState<string | null>(null)

  useEffect(() => {
    import("../data/services/workerService").then(({ WorkerService }) => {
      WorkerService.getProfile()
        .then(setProfile)
        .catch(console.error)
    })

    import("../data/services/notificationService").then(({ notificationService }) => {
      setLoadingNotifications(true)
      notificationService.getMyNotifications()
        .then(res => {
          setNotifications(res.notifications)
          setNotificationError(null)
        })
        .catch(err => {
          console.error(err)
          setNotificationError("Unable to load notifications. Please try again.")
        })
        .finally(() => setLoadingNotifications(false))
    })
  }, [])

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
    emergencyContact,
    setEmergencyContact,
    documents,
    setDocuments,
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
        <div className="workspace-label">WORKER WORKSPACE</div>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <div key={item.label}>
              {item.group && <div className="nav-group">{item.group}</div>}
              <button
                className={`nav-item ${page === item.label ? "active" : ""}`}
                onClick={() => go(item.label)}
              >
                <Icon name={item.icon} size={19} />
                <span>{item.label}</span>
                {item.label === "Opportunities" && (
                  <span className="nav-count">2</span>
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
          <a className="nav-item" href={WEB_URL + "/worker"}>
            <Icon name="opportunity" size={18} /> Gigs & GPS check-in
          </a>
          <button
            className="nav-item"
            onClick={() => setModal("Pehchaan support")}
          >
            <Icon name="help" size={18} /> Help & support
          </button>
          <button
            className="sidebar-profile"
            title="Log out"
            onClick={async () => {
              await signOut()
              navigate("/login", { replace: true })
            }}
          >
            <img src={portrait} alt="" />
            <span>
              <strong>{profile?.name || "Ramesh Kumar"}</strong>
              <small>Worker account</small>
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
              <img src={portrait} alt="Ramesh Kumar" />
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
              <button onClick={() => go("Design system")}>Design system</button>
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
                  modal.includes("Sign in")
                    ? "identity"
                    : modal.includes("support")
                      ? "help"
                      : "shield"
                }
                size={25}
              />
            </span>
            <h2 id="modal-title">{modal}</h2>
            {modal === "Sign in to Pehchaan" ? (
              <>
                <p>Your identity. Your work. Your future.</p>
                <div className="role-tabs">
                  {["Worker", "Contractor", "Administrator"].map((r) => (
                    <button
                      key={r}
                      className={role === r ? "selected" : ""}
                      onClick={() => setRole(r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (authStep === 0) {
                      setAuthStep(1)
                    } else {
                      if (role !== "Worker") {
                        notify(
                          `${role} workspace is planned for the next phase.`,
                        )
                      } else notify("Signed in to your worker workspace.")
                      setModal(null)
                    }
                  }}
                >
                  {authStep === 0 ? (
                    <>
                      <label className="field-label" htmlFor="phone">
                        Mobile number
                      </label>
                      <div className="phone-input">
                        <span>+91</span>
                        <input
                          id="phone"
                          type="tel"
                          autoComplete="tel-national"
                          placeholder="Enter your 10-digit number"
                          pattern="[0-9]{10}"
                          maxLength={10}
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>
                      <p className="form-hint">
                        We'll use this number to identify your account.
                      </p>
                    </>
                  ) : (
                    <>
                      <label className="field-label" htmlFor="otp">
                        Demo verification code
                      </label>
                      <input
                        id="otp"
                        autoComplete="one-time-code"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        required
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="Enter any 6 digits"
                      />
                      <p className="form-hint">
                        Prototype only: no SMS is sent. Enter any six digits.
                      </p>
                      <button
                        className="text-link"
                        type="button"
                        onClick={() => setAuthStep(0)}
                      >
                        Change mobile number
                      </button>
                    </>
                  )}
                  <button className="primary-button full-width" type="submit">
                    {authStep === 0 ? "Continue securely" : "Verify & continue"}
                    <Icon name="arrow" size={17} />
                  </button>
                </form>
                <div className="secure-note">
                  <Icon name="shield" size={15} /> Your information is private
                  and protected.
                </div>
              </>
            ) : modal === "Choose your language" ? (
              <>
                <p>Select your preferred workspace language.</p>
                {["English", "हिन्दी"].map((lang) => (
                  <button
                    className="language-option"
                    key={lang}
                    onClick={() => {
                      setLanguage(lang)
                      setModal(null)
                      notify(
                        lang === "English"
                          ? "English selected."
                          : "हिन्दी चुनी गई। Full translation is coming soon.",
                      )
                    }}
                  >
                    {lang}
                    {language === lang && <Icon name="check" size={17} />}
                  </button>
                ))}
                <p className="form-hint">
                  Hindi greeting is available. Full interface translation is
                  planned.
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
                    <strong>Ramesh Kumar</strong>
                    <p>PH-2025-084729 · Mason</p>
                  </div>
                </div>
                <button
                  className="primary-button full-width"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        "Pehchaan worker ID: PH-2025-084729\nRamesh Kumar · Mason · Pune, Maharashtra",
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
              <>
                <p>Add someone we can contact in case of an emergency.</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const form = e.currentTarget
                    setEmergencyContact({
                      name: (form.elements.namedItem(
                        "contact-name",
                      ) as HTMLInputElement).value,
                      phone: (form.elements.namedItem(
                        "contact-phone",
                      ) as HTMLInputElement).value,
                    })
                    notify(
                      "Your emergency contact has been saved for this session.",
                    )
                    setModal(null)
                  }}
                >
                  <label className="field-label" htmlFor="contact-name">
                    Emergency contact name
                  </label>
                  <input
                    id="contact-name"
                    name="contact-name"
                    placeholder="Full name"
                    defaultValue={emergencyContact?.name}
                    required
                  />
                  <label className="field-label" htmlFor="contact-phone">
                    Mobile number
                  </label>
                  <input
                    id="contact-phone"
                    name="contact-phone"
                    defaultValue={emergencyContact?.phone}
                    type="tel"
                    pattern="[0-9]{10}"
                    placeholder="10-digit mobile number"
                    required
                  />
                  <label className="field-label" htmlFor="relationship">
                    Relationship
                  </label>
                  <select id="relationship">
                    <option>Spouse</option>
                    <option>Parent</option>
                    <option>Sibling</option>
                    <option>Friend</option>
                  </select>
                  <button className="primary-button full-width">
                    Save contact
                    <Icon name="check" size={17} />
                  </button>
                </form>
              </>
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
              <>
                <p>Add a skill to request verification.</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    notify(
                      "Skill verification request submitted for this session.",
                    )
                    setModal(null)
                  }}
                >
                  <label className="field-label" htmlFor="skill">
                    Skill name
                  </label>
                  <input id="skill" placeholder="e.g. Tile laying" required />
                  <label className="field-label" htmlFor="experience">
                    Years of experience
                  </label>
                  <input
                    id="experience"
                    type="number"
                    min="0"
                    max="60"
                    required
                  />
                  <button className="primary-button full-width">
                    Request verification
                    <Icon name="arrow" size={16} />
                  </button>
                </form>
              </>
            ) : modal === "Pehchaan support" ? (
              <>
                <p>
                  A little help can make a big difference. Our team is here for
                  you.
                </p>
                <div className="support-card">
                  <Icon name="phone" />
                  <div>
                    <strong>1800 123 4567</strong>
                    <p>Demo helpline · Mon – Sat, 9 AM – 6 PM</p>
                  </div>
                </div>
                <p className="muted">
                  For account, wage or document questions, contact your site
                  coordinator. This prototype helpline is illustrative.
                </p>
              </>
            ) : modal === "Notifications" ? (
              <>
                <p>Stay updated on your work, payments and verifications.</p>
                {loadingNotifications ? (
                  <div className="state-message">
                    <div className="spinner" />
                    <p>Loading notifications...</p>
                  </div>
                ) : notificationError ? (
                  <div className="state-message error">
                    <Icon name="shield" size={32} />
                    <p>{notificationError}</p>
                    <button 
                      className="text-link"
                      onClick={() => {
                        setLoadingNotifications(true);
                        setNotificationError(null);
                        import("../data/services/notificationService").then(({ notificationService }) => {
                          notificationService.getMyNotifications()
                            .then(res => setNotifications(res.notifications))
                            .catch(() => setNotificationError("Unable to load notifications. Please try again."))
                            .finally(() => setLoadingNotifications(false))
                        })
                      }}
                    >
                      Retry
                    </button>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="state-message">
                    <Icon name="bell" size={32} />
                    <p>No notifications yet.</p>
                  </div>
                ) : (
                  <div className="notification-list">
                    {notifications.map(notification => (
                      <div key={notification.id}>
                        <span className={`status-dot ${!notification.isRead ? 'unread' : ''}`} />
                        <p>
                          <strong>{notification.title}</strong>
                          {notification.priority === 'HIGH' && <span className="priority-badge high" style={{ marginLeft: '8px', fontSize: '11px', background: '#ffeded', color: '#d32f2f', padding: '2px 6px', borderRadius: '4px' }}>High</span>}
                          {notification.priority === 'URGENT' && <span className="priority-badge urgent" style={{ marginLeft: '8px', fontSize: '11px', background: '#d32f2f', color: '#fff', padding: '2px 6px', borderRadius: '4px' }}>Urgent</span>}
                          <br />
                          {notification.message}
                          <br />
                          <small>{new Date(notification.createdAt).toLocaleDateString()} {new Date(notification.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</small>
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : modal.includes("Document") || modal.includes("Receipt") ? (
              <>
                <div className="document-preview">
                  <Icon name="document" size={40} />
                  <p>Document preview placeholder</p>
                </div>
                <button className="primary-button full-width" onClick={() => setModal(null)}>
                  Close document
                </button>
              </>
            ) : modal.includes("Attendance") ? (
              <>
                <p>Attendance record for {modal.split("· ")[1]}</p>
                <div className="info-list">
                  <div>
                    <span>Worksite</span>
                    <strong>Skyline Residency</strong>
                  </div>
                  <div>
                    <span>Contractor</span>
                    <strong>Sharma Constructions</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong className="green-text">Present</strong>
                  </div>
                  <div>
                    <span>Logged by</span>
                    <strong>Site supervisor</strong>
                  </div>
                </div>
              </>
            ) : modal.includes("Employment details") ? (
              <>
                <p>Current employment record at Skyline Residency</p>
                <div className="info-list">
                  <div>
                    <span>Employer</span>
                    <strong>Sharma Constructions Pvt. Ltd.</strong>
                  </div>
                  <div>
                    <span>Role</span>
                    <strong>Mason</strong>
                  </div>
                  <div>
                    <span>Daily wage</span>
                    <strong>₹800 / day</strong>
                  </div>
                  <div>
                    <span>Working days</span>
                    <strong>Monday – Saturday</strong>
                  </div>
                </div>
              </>
            ) : modal.includes("Advanced masonry") ? (
              <>
                <p>Register for the upcoming skill development workshop.</p>
                <div className="info-list">
                  <div>
                    <span>Dates</span>
                    <strong>05 – 07 July 2025</strong>
                  </div>
                  <div>
                    <span>Location</span>
                    <strong>Pune Skill Development Centre</strong>
                  </div>
                  <div>
                    <span>Cost</span>
                    <strong className="green-text">Free for registered workers</strong>
                  </div>
                </div>
                <button 
                  className="primary-button full-width"
                  onClick={() => {
                    notify("Registration request sent successfully.")
                    setModal(null)
                  }}
                >
                  Register for training
                </button>
              </>
            ) : (
              <>
                <p>Check your eligibility for {modal}.</p>
                <p className="muted">This feature is part of the welfare scheme integration planned for the next phase.</p>
                <button className="primary-button full-width" onClick={() => setModal(null)}>
                  Close
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
