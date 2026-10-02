import { useEffect, useState } from "react"
import {
  Alert,
  Badge,
  Button,
  Card,
  Check,
  Field,
  FileUpload,
  Icon,
  IDCard,
  Logo,
  Select,
  Text,
  Textarea,
} from "./components/ui"
import { initialProfile, type Role, type WorkerProfile } from "./data"

type AuthProps = {
  screen: string
  navigate: (screen: string) => void
  onLogin: (role: Role) => void
  onRegister: (profile: WorkerProfile) => void
  copyID: (id: string) => void
  notify: (message: string) => void
}
const onboardingSteps = [
  "Basic Information",
  "Contact Information",
  "Work Information",
  "Skills",
  "Documents",
  "Review",
  "Pehchaan ID",
]
const blankProfile: WorkerProfile = {
  ...initialProfile,
  name: "",
  dob: "",
  gender: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "Maharashtra",
  postal: "",
  role: "",
  workType: "Construction",
  experience: "",
  verified: false,
  id: "",
}
function loadDraft() {
  try {
    const value = sessionStorage.getItem("pehchaan-onboarding")
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}
export default function AuthScreens({
  screen,
  navigate,
  onLogin,
  onRegister,
  copyID,
  notify,
}: AuthProps) {
  const [role, setRole] = useState<Role>("Worker")
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [code, setCode] = useState("")
  const [draft] = useState(loadDraft)
  const [profile, setProfile] = useState<WorkerProfile>(
    draft?.profile || blankProfile,
  )
  const [step, setStep] = useState<number>(draft?.step || 0)
  const [selectedSkills, setSelectedSkills] = useState<string[]>(
    draft?.skills || [],
  )
  const [skillLevels, setSkillLevels] = useState<Record<string, string>>(
    draft?.levels || {},
  )
  const [documentType, setDocumentType] = useState("Worker registration")
  const [documentName, setDocumentName] = useState<string>(
    draft?.documentName || "",
  )
  const [company, setCompany] = useState("")
  const [contactName, setContactName] = useState("")
  const [companyEmail, setCompanyEmail] = useState("")
  const [companyPhone, setCompanyPhone] = useState("")
  const [companyCity, setCompanyCity] = useState("")
  const [terms, setTerms] = useState(false)
  useEffect(() => {
    setErrors({})
    setSent(false)
  }, [screen])
  const update = (key: keyof WorkerProfile, value: string) => {
    setProfile((p) => ({ ...p, [key]: value }))
    setErrors((e) => ({ ...e, [key]: "" }))
  }
  const validIdentifier = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ||
    /^(?:\+91\s?)?[6-9]\d{9}$/.test(value.replace(/\s/g, ""))
  const field = (
    key: keyof WorkerProfile,
    label: string,
    type = "text",
    hint?: string,
    required = true,
  ) => (
    <Field
      key={key}
      label={label}
      type={type}
      value={String(profile[key])}
      required={required}
      hint={hint}
      error={errors[key]}
      onChange={(e) => update(key, e.target.value)}
      max={type === "date" ? new Date().toISOString().slice(0, 10) : undefined}
      min={type === "number" ? 0 : undefined}
    />
  )
  const saveDraft = (nextStep = step) => {
    try {
      sessionStorage.setItem(
        "pehchaan-onboarding",
        JSON.stringify({
          profile,
          step: nextStep,
          skills: selectedSkills,
          levels: skillLevels,
          documentName,
        }),
      )
    } catch {
      notify(
        "Browser storage is unavailable. Keep this tab open to retain your progress.",
      )
    }
  }
  const next = () => {
    const e: Record<string, string> = {}
    if (step === 0) {
      if (!profile.name.trim()) e.name = "Please enter your full name."
      if (!profile.dob) e.dob = "Choose your date of birth."
      else if (profile.dob >= new Date().toISOString().slice(0, 10))
        e.dob = "Date of birth must be in the past."
      if (!profile.gender) e.gender = "Select a gender or prefer not to say."
    }
    if (step === 1) {
      if (!/^[6-9]\d{9}$/.test(profile.phone))
        e.phone = "Enter a valid 10-digit Indian mobile number."
      if (profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email))
        e.email = "Enter a valid email address."
      for (const key of ["address", "city", "state"] as const)
        if (!profile[key].trim()) e[key] = "This information is required."
      if (!/^\d{6}$/.test(profile.postal))
        e.postal = "Enter a 6-digit postal code."
    }
    if (step === 2) {
      if (!profile.role.trim()) e.role = "Tell us your current role."
      if (
        profile.experience === "" ||
        Number(profile.experience) < 0 ||
        Number(profile.experience) > 65
      )
        e.experience = "Enter experience between 0 and 65 years."
    }
    if (step === 3 && !selectedSkills.length)
      e.skills = "Choose at least one skill. You can update your skills later."
    setErrors(e)
    if (Object.keys(e).length) {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    if (step === 5) {
      const id = `PEH-${
        profile.state === "Maharashtra" ? "MH" : "IN"
      }-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      setProfile((p) => ({ ...p, id, verified: false }))
      setStep(6)
      try {
        sessionStorage.removeItem("pehchaan-onboarding")
      } catch {}
      return
    }
    saveDraft(step + 1)
    setStep(step + 1)
  }
  const authHeader = (
    <header className="public-header">
      <Button
        variant="ghost"
        className="logo-button"
        onClick={() => navigate("Landing Page")}
        aria-label="Pehchaan home"
      >
        <Logo />
      </Button>
      <div>
        <Button variant="ghost" onClick={() => navigate("Design system")}>
          Design system
        </Button>
        <Button variant="secondary" onClick={() => onLogin("Worker")}>
          Explore demo
          <Icon name="arrow" size={16} />
        </Button>
      </div>
    </header>
  )
  if (screen === "Landing Page")
    return (
      <div className="public-site">
        {authHeader}
        <main>
          <section className="landing-hero">
            <div className="landing-copy">
              <span className="landing-kicker">
                <Icon name="shield" size={16} /> Dignity in every day of work
              </span>
              <Text as="h1" variant="display">
                Your identity.
                <br />
                Your work.
                <br />
                <span>Your future.</span>
              </Text>
              <Text variant="body-large">
                A digital livelihood identity that helps workers build trusted
                records of their work, skills, wages and opportunities.
              </Text>
              <div className="landing-actions">
                <Button
                  endIcon="arrow"
                  onClick={() => {
                    setStep(0)
                    navigate("Worker Registration")
                  }}
                >
                  Get Started
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => navigate("Contractor Registration")}
                >
                  I'm a Contractor
                </Button>
              </div>
              <Text variant="body-small">
                Already have an account?{" "}
                <Button
                  variant="ghost"
                  className="inline-link"
                  onClick={() => navigate("Login")}
                >
                  Login to Pehchaan
                </Button>
              </Text>
              <div className="landing-trust">
                <Icon name="shield" size={18} />
                <span>Built for people. Designed for trust.</span>
              </div>
            </div>
            <div className="landing-visual">
              <img
                src="/images/construction-workers.jpg"
                alt="Workers building together at an Indian construction site"
              />
              <div className="landing-photo-label">
                <Logo light />
                <span>
                  Recognising work.
                  <br />
                  Respecting people.
                </span>
              </div>
              <div className="floating-id">
                <IDCard onCopy={copyID} compact />
              </div>
            </div>
          </section>
          <section className="landing-flow">
            <Text variant="label" className="eyebrow">
              A SIMPLE PATH TO MORE POSSIBILITIES
            </Text>
            <div>
              {[
                { title: "You, the worker", icon: "users" },
                { title: "Your Pehchaan ID", icon: "identity" },
                { title: "Work · Skills · Wages · Benefits", icon: "work" },
                { title: "Better opportunities", icon: "opportunity" },
              ].map((s, i) => (
                <div key={s.title}>
                  <span>
                    <Icon
                      name={
                        s.icon as "users" | "identity" | "work" | "opportunity"
                      }
                      size={25}
                    />
                  </span>
                  <Text as="h3" variant="h4">
                    {s.title}
                  </Text>
                  {i < 3 && <Icon name="arrow" size={20} />}
                </div>
              ))}
            </div>
          </section>
          <section className="landing-benefits">
            <div className="landing-section-heading">
              <Text variant="label" className="eyebrow">
                ONE PLATFORM. SHARED PROGRESS.
              </Text>
              <Text as="h2" variant="h1">
                Your work deserves a record.
                <br />
                Your future deserves a chance.
              </Text>
            </div>
            <div className="feature-grid">
              {[
                {
                  icon: "identity",
                  title: "An identity that stays with you",
                  text: "Keep a persistent livelihood identity as you move between worksites, contractors and opportunities.",
                },
                {
                  icon: "skill",
                  title: "For workers",
                  text: "Make skills visible, track your work and wages, and keep important documents together.",
                },
                {
                  icon: "building",
                  title: "For contractors",
                  text: "Organise workforce records, confirm experience, and create clearer attendance and wage records.",
                },
                {
                  icon: "shield",
                  title: "Connected to welfare",
                  text: "Understand scheme benefits and requirements, with guidance to official sources — not automatic eligibility.",
                },
              ].map((f) => (
                <Card key={f.title} className="landing-benefit">
                  <span className="feature-icon">
                    <Icon
                      name={
                        f.icon as "identity" | "skill" | "building" | "shield"
                      }
                      size={24}
                    />
                  </span>
                  <Text as="h3" variant="h3">
                    {f.title}
                  </Text>
                  <Text variant="body">{f.text}</Text>
                </Card>
              ))}
            </div>
          </section>
          <section className="landing-cta">
            <Text as="h2" variant="h1">
              A stronger identity.
              <br />A better tomorrow.
            </Text>
            <Button
              onClick={() => navigate("Worker Registration")}
              endIcon="arrow"
            >
              Build your Pehchaan
            </Button>
          </section>
        </main>
        <footer className="public-footer">
          <Logo />
          <span>© 2025 Pehchaan · Interactive prototype</span>
          <Button variant="ghost" onClick={() => navigate("Login")}>
            Login
          </Button>
        </footer>
      </div>
    )
  if (screen === "Worker Registration")
    return (
      <div className="onboarding-shell">
        {authHeader}
        <main className="onboarding-main">
          <div className="onboarding-intro">
            <Text variant="label" className="eyebrow">
              YOUR PEHCHAAN STARTS HERE
            </Text>
            <Text as="h1" variant="h1">
              Let's build your livelihood identity.
            </Text>
            <Text variant="body">
              A few simple steps. A profile that grows with you.
            </Text>
          </div>
          <div className="onboarding-layout">
            <aside className="step-sidebar">
              <ol>
                {onboardingSteps.map((label, i) => (
                  <li
                    key={label}
                    className={i === step ? "current" : i < step ? "done" : ""}
                  >
                    <span>
                      {i < step ? <Icon name="check" size={17} /> : i + 1}
                    </span>
                    <div>
                      <strong>{label}</strong>
                      <small>
                        {i < step
                          ? "Completed"
                          : i === step
                            ? "In progress"
                            : "Coming up"}
                      </small>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="onboarding-help">
                <Icon name="help" size={21} />
                <Text as="h3" variant="h4">
                  Need a hand?
                </Text>
                <Text variant="body-small">
                  Your site coordinator can help you complete this profile. Do
                  not share account passwords.
                </Text>
              </div>
            </aside>
            <Card className="onboarding-card">
              <div className="onboarding-step-top">
                <Text variant="caption">STEP {step + 1} OF 7</Text>
                <span>
                  <Icon name="shield" size={14} /> Progress kept in this tab
                </span>
              </div>
              <div className="onboarding-progress">
                <span className={`step-progress-${step + 1}`} />
              </div>
              <Text as="h2" variant="h2">
                {step === 6 ? "Your Pehchaan is ready." : onboardingSteps[step]}
              </Text>
              <Text variant="body-small">
                {
                  [
                    "Tell us a little about yourself. Fields marked * are required.",
                    "How can we reach you? Your details are not shared publicly.",
                    "Help us understand your work and experience.",
                    "Choose what you know. Every practical skill counts.",
                    "Add a document if you have one. You can also do this later.",
                    "Check your information. You can go back and make changes.",
                    "Your demo ID is unique to this profile. Official verification is still pending.",
                  ][step]
                }
              </Text>
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault()
                  next()
                }}
              >
                {step === 0 && (
                  <div className="onboarding-fields">
                    {field(
                      "name",
                      "Full name",
                      "text",
                      "Use the name you use for your work records.",
                    )}
                    {field("dob", "Date of birth", "date")}
                    <Select
                      label="Gender"
                      options={[
                        "",
                        "Male",
                        "Female",
                        "Non-binary",
                        "Prefer not to say",
                      ]}
                      required
                      value={profile.gender}
                      error={errors.gender}
                      onChange={(e) => update("gender", e.target.value)}
                    />
                  </div>
                )}
                {step === 1 && (
                  <div className="onboarding-fields">
                    <div className="form-grid">
                      {field(
                        "phone",
                        "Mobile number",
                        "tel",
                        "10 digits, without +91",
                      )}
                      {field(
                        "email",
                        "Email (optional)",
                        "email",
                        undefined,
                        false,
                      )}
                    </div>
                    {field(
                      "address",
                      "Address",
                      "text",
                      "House number, street or locality",
                    )}
                    <div className="form-grid">
                      {field("city", "City")}
                      <Select
                        label="State"
                        required
                        options={[
                          "Maharashtra",
                          "Gujarat",
                          "Karnataka",
                          "Delhi",
                          "Uttar Pradesh",
                          "Rajasthan",
                          "Tamil Nadu",
                          "Telangana",
                          "West Bengal",
                          "Bihar",
                          "Madhya Pradesh",
                          "Kerala",
                          "Punjab",
                          "Haryana",
                          "Odisha",
                          "Other",
                        ]}
                        value={profile.state}
                        onChange={(e) => update("state", e.target.value)}
                      />
                    </div>
                    {field("postal", "Postal code", "text", "6-digit PIN code")}
                  </div>
                )}
                {step === 2 && (
                  <div className="onboarding-fields">
                    <Select
                      label="Current work type"
                      options={[
                        "Construction",
                        "Manufacturing",
                        "Building services",
                        "Other",
                      ]}
                      value={profile.workType}
                      onChange={(e) => update("workType", e.target.value)}
                    />
                    {field(
                      "role",
                      "Current role",
                      "text",
                      "For example, Mason or Construction Helper",
                    )}
                    {field(
                      "experience",
                      "Experience (years)",
                      "number",
                      "Enter 0 if you are just starting out.",
                    )}
                  </div>
                )}
                {step === 3 && (
                  <div className="onboarding-fields">
                    <Text variant="label">Your skills *</Text>
                    <div className="onboarding-skill-options">
                      {[
                        "Masonry",
                        "Carpentry",
                        "Welding",
                        "Plumbing",
                        "Electrical Work",
                        "Painting",
                        "General construction",
                      ].map((s) => (
                        <Check
                          key={s}
                          label={s}
                          checked={selectedSkills.includes(s)}
                          onChange={(e) =>
                            setSelectedSkills(
                              e.target.checked
                                ? [...selectedSkills, s]
                                : selectedSkills.filter((v) => v !== s),
                            )
                          }
                        />
                      ))}
                    </div>
                    {errors.skills && (
                      <span className="error-text type-body-small" role="alert">
                        {errors.skills}
                      </span>
                    )}
                    {selectedSkills.map((s) => (
                      <Select
                        key={s}
                        label={`${s} proficiency`}
                        options={[
                          "Beginner",
                          "Intermediate",
                          "Advanced",
                          "Expert",
                        ]}
                        value={skillLevels[s] || "Beginner"}
                        onChange={(e) =>
                          setSkillLevels({
                            ...skillLevels,
                            [s]: e.target.value,
                          })
                        }
                      />
                    ))}
                  </div>
                )}
                {step === 4 && (
                  <div className="onboarding-fields">
                    <Select
                      label="Document type"
                      options={[
                        "Worker registration",
                        "Identity proof",
                        "Work experience certificate",
                        "Skill certificate",
                        "Bank account proof",
                      ]}
                      value={documentType}
                      onChange={(e) => setDocumentType(e.target.value)}
                    />
                    <FileUpload
                      file={documentName}
                      onFile={(file) => {
                        if (file.size > 5 * 1024 * 1024) {
                          notify("Choose a file smaller than 5 MB.")
                          return
                        }
                        if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
                          notify("Choose a PDF, JPG or PNG.")
                          return
                        }
                        setDocumentName(file.name)
                      }}
                    />
                    {documentName && (
                      <div className="record-heading">
                        <Text variant="caption">Verification status</Text>
                        <Badge>Submitted</Badge>
                      </div>
                    )}
                    <Alert title="Your documents, protected">
                      Only document metadata is retained in this prototype. No
                      upload, government verification or document processing
                      takes place.
                    </Alert>
                  </div>
                )}
                {step === 5 && (
                  <div className="review-sections">
                    {[
                      {
                        title: "Basic information",
                        step: 0,
                        rows: [
                          ["Full name", profile.name],
                          ["Date of birth", profile.dob],
                          ["Gender", profile.gender],
                        ],
                      },
                      {
                        title: "Contact information",
                        step: 1,
                        rows: [
                          ["Phone", profile.phone],
                          ["Email", profile.email || "Not added"],
                          [
                            "Address",
                            `${profile.address}, ${profile.city}, ${profile.state} ${profile.postal}`,
                          ],
                        ],
                      },
                      {
                        title: "Work information",
                        step: 2,
                        rows: [
                          ["Role", profile.role],
                          ["Work type", profile.workType],
                          ["Experience", `${profile.experience} years`],
                        ],
                      },
                      {
                        title: "Skills",
                        step: 3,
                        rows: selectedSkills.map((s) => [
                          s,
                          skillLevels[s] || "Beginner",
                        ]),
                      },
                      {
                        title: "Documents",
                        step: 4,
                        rows: [
                          [documentType, documentName || "No document added"],
                        ],
                      },
                    ].map((section) => (
                      <section key={section.title}>
                        <div className="record-heading">
                          <Text as="h3" variant="h4">
                            {section.title}
                          </Text>
                          <Button
                            variant="ghost"
                            type="button"
                            onClick={() => setStep(section.step)}
                          >
                            Edit
                          </Button>
                        </div>
                        <dl>
                          {section.rows.map(([k, v]) => (
                            <div key={k}>
                              <dt>{k}</dt>
                              <dd>{v}</dd>
                            </div>
                          ))}
                        </dl>
                      </section>
                    ))}
                    <Alert>
                      Your information will be used to create a demo livelihood
                      profile. This is not government-issued identification.
                    </Alert>
                  </div>
                )}
                {step === 6 && (
                  <div className="onboarding-complete">
                    <span className="success-circle">
                      <Icon name="check" size={30} />
                    </span>
                    <IDCard
                      name={profile.name}
                      id={profile.id}
                      status="Pending"
                      photo=""
                      onCopy={copyID}
                    />
                    <Alert title="Your first step, complete" tone="success">
                      Your demo livelihood ID is ready. Your worker identity and
                      skills still require verification.
                    </Alert>
                    <Button
                      type="button"
                      endIcon="arrow"
                      onClick={() => onRegister(profile)}
                    >
                      Go to my profile
                    </Button>
                  </div>
                )}
                {step < 6 && (
                  <div className="onboarding-actions">
                    <Button
                      variant="secondary"
                      icon="back"
                      type="button"
                      disabled={step === 0}
                      onClick={() => {
                        setErrors({})
                        setStep(step - 1)
                      }}
                    >
                      Back
                    </Button>
                    <Button type="submit" endIcon="arrow">
                      {step === 5
                        ? "Create my Pehchaan ID"
                        : step === 4 && !documentName
                          ? "Skip for now"
                          : "Save & Next"}
                    </Button>
                  </div>
                )}
              </form>
              {step < 6 && (
                <div className="onboarding-save">
                  <Icon name="shield" size={15} />
                  <span>Progress saved when you continue.</span>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      saveDraft()
                      notify(
                        "Progress saved in this browser tab. You can resume worker registration.",
                      )
                      navigate("Login")
                    }}
                  >
                    Save & exit
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </main>
      </div>
    )
  return (
    <div className="auth-shell">
      {authHeader}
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
          <Text variant="body-large">
            A trusted home for your work, your skills, and the possibilities
            ahead.
          </Text>
          <div className="auth-story-photo">
            <img
              src="/images/construction-workers.jpg"
              alt="A team of construction workers in India"
            />
          </div>
          <span>
            <Icon name="shield" size={18} /> Built for people who build our
            nation.
          </span>
        </aside>
        <div className="auth-form-panel">
          <div className="auth-form-inner">
            {screen === "Login" && (
              <>
                <Text variant="label" className="eyebrow">
                  WELCOME TO PEHCHAAN
                </Text>
                <Text as="h2" variant="h1">
                  Good to have you back.
                </Text>
                <Text variant="body">Login to your livelihood workspace.</Text>
                <div className="role-picker">
                  {(["Worker", "Contractor", "Admin"] as Role[]).map((r) => (
                    <Button
                      variant="ghost"
                      aria-pressed={role === r}
                      key={r}
                      className={role === r ? "selected" : ""}
                      onClick={() => setRole(r)}
                    >
                      {r}
                    </Button>
                  ))}
                </div>
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault()
                    const err: Record<string, string> = {}
                    if (!validIdentifier(identifier))
                      err.identifier =
                        "Enter a valid email address or 10-digit mobile number."
                    if (password.length < 8)
                      err.password =
                        "Your password must have at least 8 characters."
                    setErrors(err)
                    if (Object.keys(err).length) return
                    setLoading(true)
                    window.setTimeout(() => {
                      setLoading(false)
                      if (remember)
                        notify(
                          "Demo session started. Remember me will be connected with production authentication.",
                        )
                      onLogin(role)
                    }, 700)
                  }}
                >
                  <Field
                    label="Email or phone number"
                    placeholder="Email or 10-digit mobile number"
                    autoComplete="username"
                    required
                    value={identifier}
                    error={errors.identifier}
                    icon="identity"
                    onChange={(e) => {
                      setIdentifier(e.target.value)
                      setErrors({ ...errors, identifier: "" })
                    }}
                  />
                  <div className="password-field">
                    <Field
                      label="Password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      value={password}
                      error={errors.password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        setErrors({ ...errors, password: "" })
                      }}
                    />
                    <Button
                      variant="ghost"
                      type="button"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      <Icon name="eye" size={18} />
                    </Button>
                  </div>
                  <div className="login-options">
                    <Check
                      label="Remember me"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    <Button
                      variant="ghost"
                      type="button"
                      className="inline-link"
                      onClick={() => navigate("Forgot Password")}
                    >
                      Forgot password?
                    </Button>
                  </div>
                  <Button
                    className="full-width"
                    type="submit"
                    loading={loading}
                    endIcon="arrow"
                  >
                    {loading ? "Logging in…" : "Login"}
                  </Button>
                </form>
                <div className="auth-register">
                  <Text variant="body-small">New to Pehchaan?</Text>
                  <Button
                    variant="secondary"
                    className="full-width"
                    onClick={() =>
                      navigate(
                        role === "Contractor"
                          ? "Contractor Registration"
                          : "Worker Registration",
                      )
                    }
                  >
                    Create an account
                  </Button>
                </div>
                <Alert title="Interactive demo">
                  Use any valid email/phone and a password of 8+ characters. No
                  real authentication or password storage is performed.
                </Alert>
              </>
            )}
            {screen === "Forgot Password" && (
              <>
                <Text variant="label" className="eyebrow">
                  ACCOUNT SUPPORT
                </Text>
                <Text as="h2" variant="h1">
                  Forgot your password?
                </Text>
                <Text variant="body">
                  Enter your registered email or phone. We'll show you the next
                  step.
                </Text>
                {!sent ? (
                  <form
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!validIdentifier(identifier)) {
                        setErrors({
                          identifier:
                            "Enter a valid email or Indian mobile number.",
                        })
                        return
                      }
                      setLoading(true)
                      setTimeout(() => {
                        setLoading(false)
                        setSent(true)
                      }, 600)
                    }}
                  >
                    <Field
                      label="Email or phone number"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      error={errors.identifier}
                      placeholder="Email or mobile number"
                    />
                    <Button
                      className="full-width"
                      type="submit"
                      loading={loading}
                    >
                      Send reset instructions
                    </Button>
                  </form>
                ) : (
                  <>
                    <Alert title="Reset instructions preview" tone="success">
                      In production, instructions would be sent to your
                      registered contact. No email or SMS has been sent in this
                      demo.
                    </Alert>
                    <Button
                      className="full-width"
                      onClick={() => navigate("Account Verification")}
                    >
                      Preview verification
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  icon="back"
                  onClick={() => navigate("Login")}
                >
                  Back to Login
                </Button>
              </>
            )}
            {screen === "Account Verification" && (
              <>
                <Text variant="label" className="eyebrow">
                  KEEP YOUR ACCOUNT SAFE
                </Text>
                <Text as="h2" variant="h1">
                  Verify your account
                </Text>
                <Text variant="body">
                  Enter the 6-digit code sent to your registered contact in the
                  production flow.
                </Text>
                {!sent ? (
                  <form
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!/^\d{6}$/.test(code)) {
                        setErrors({
                          code: "Enter a 6-digit verification code.",
                        })
                        return
                      }
                      setLoading(true)
                      setTimeout(() => {
                        setLoading(false)
                        setSent(true)
                      }, 600)
                    }}
                  >
                    <Field
                      label="Verification code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      error={errors.code}
                      placeholder="000000"
                      hint="Demo only: enter any six digits. No SMS is sent."
                    />
                    <Button
                      className="full-width"
                      type="submit"
                      loading={loading}
                    >
                      Verify account
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="full-width"
                      onClick={() =>
                        notify(
                          "This is a verification preview. No new code has been sent.",
                        )
                      }
                    >
                      Resend code
                    </Button>
                  </form>
                ) : (
                  <>
                    <Alert title="Demo account verified" tone="success">
                      Your verification preview is complete. Production
                      verification will require a secure backend.
                    </Alert>
                    <Button
                      className="full-width"
                      onClick={() => navigate("Login")}
                    >
                      Continue to Login
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  icon="back"
                  onClick={() => navigate("Login")}
                >
                  Back to Login
                </Button>
              </>
            )}
            {screen === "Contractor Registration" && (
              <>
                <Text variant="label" className="eyebrow">
                  BUILD A TRUSTED WORKFORCE
                </Text>
                <Text as="h2" variant="h1">
                  Register your organisation
                </Text>
                <Text variant="body">
                  Create clearer work records for you and your workers.
                </Text>
                {!sent ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!terms) {
                        setErrors({ terms: "Please agree to continue." })
                        return
                      }
                      setLoading(true)
                      setTimeout(() => {
                        setLoading(false)
                        setSent(true)
                      }, 700)
                    }}
                  >
                    <Field
                      label="Organisation name"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Registered company or business"
                    />
                    <Field
                      label="Contact person's name"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                    />
                    <div className="form-grid">
                      <Field
                        label="Business email"
                        type="email"
                        required
                        value={companyEmail}
                        onChange={(e) => setCompanyEmail(e.target.value)}
                      />
                      <Field
                        label="Phone number"
                        type="tel"
                        pattern="[6-9][0-9]{9}"
                        required
                        value={companyPhone}
                        onChange={(e) => setCompanyPhone(e.target.value)}
                        hint="10-digit Indian mobile"
                      />
                    </div>
                    <Field
                      label="City"
                      required
                      value={companyCity}
                      onChange={(e) => setCompanyCity(e.target.value)}
                    />
                    <Select
                      label="State"
                      options={[
                        "Maharashtra",
                        "Gujarat",
                        "Karnataka",
                        "Delhi",
                        "Other",
                      ]}
                    />
                    <Check
                      label="I agree to create a demo contractor account."
                      required
                      checked={terms}
                      onChange={(e) => setTerms(e.target.checked)}
                    />
                    {errors.terms && (
                      <Text variant="caption" className="error-text">
                        {errors.terms}
                      </Text>
                    )}
                    <Button
                      className="full-width"
                      type="submit"
                      loading={loading}
                    >
                      Register organisation
                    </Button>
                  </form>
                ) : (
                  <>
                    <Alert title="Registration preview complete" tone="success">
                      {company} has been added to this demo session. No official
                      organisation verification has been performed.
                    </Alert>
                    <Button
                      className="full-width"
                      onClick={() => navigate("Account Verification")}
                    >
                      Continue to verification
                    </Button>
                  </>
                )}
                <Text variant="body-small">
                  Already registered?{" "}
                  <Button
                    variant="ghost"
                    className="inline-link"
                    onClick={() => navigate("Login")}
                  >
                    Login
                  </Button>
                </Text>
              </>
            )}
          </div>
          <div className="auth-security">
            <Icon name="shield" size={16} />
            <Text variant="caption">
              Your information is private. Your identity is yours.
            </Text>
          </div>
        </div>
      </main>
    </div>
  )
}
