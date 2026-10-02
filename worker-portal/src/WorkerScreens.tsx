import { useState, useMemo, type ReactNode } from "react"
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Check,
  EmptyState,
  Field,
  FileUpload,
  Icon,
  IconButton,
  IDCard,
  Modal,
  PageHeading,
  Pagination,
  Select,
  StatCard,
  Tabs,
  Text,
  Toggle,
  type IconName,
} from "./components/ui"
import {
  employmentRecords,
  initialSkills,
  money,
  schemes,
  wages,
  type Scheme,
  type Skill,
  type WorkerProfile,
  type Wage,
} from "./data"

type Props = {
  page: string
  profile: WorkerProfile
  setProfile: (p: WorkerProfile) => void
  navigate: (page: string) => void
  notify: (message: string) => void
  copyID: (id: string) => void
}
function DetailList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="detail-list">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
function SectionLink({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <Button variant="ghost" endIcon="arrow" onClick={onClick}>
      {children}
    </Button>
  )
}
export default function WorkerScreens({
  page,
  profile,
  setProfile,
  navigate,
  notify,
  copyID,
}: Props) {
  const [skills, setSkills] = useState<Skill[]>(initialSkills)
  const [modal, setModal] = useState<string | null>(null)
  const [editProfile, setEditProfile] = useState(profile)
  const [skillName, setSkillName] = useState("")
  const [proficiency, setProficiency] = useState("Intermediate")
  const [skillCategory, setSkillCategory] = useState("Construction")
  const [skillFilter, setSkillFilter] = useState("All skills")
  const [documents, setDocuments] = useState([
    {
      name: "Worker registration.pdf",
      type: "Worker registration",
      status: "Verified",
    },
    {
      name: "Bank account proof.pdf",
      type: "Bank account proof",
      status: "Verified",
    },
  ])
  const [employmentFilter, setEmploymentFilter] = useState("All")
  const [employmentSearch, setEmploymentSearch] = useState("")
  const [selectedEmployment, setSelectedEmployment] =
    useState<typeof employmentRecords[number] | null>(null)
  const [wageStatus, setWageStatus] = useState("All statuses")
  const [worksite, setWorksite] = useState("All worksites")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [wagePage, setWagePage] = useState(1)
  const [selectedWage, setSelectedWage] = useState<Wage | null>(null)
  const [schemeCategory, setSchemeCategory] = useState("All schemes")
  const [schemeSearch, setSchemeSearch] = useState("")
  const [schemeStatus, setSchemeStatus] = useState("All statuses")
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null)
  const [schemeApplications, setSchemeApplications] =
    useState<Record<string, string>>({})
  const [notificationRead, setNotificationRead] = useState(false)
  const [sms, setSms] = useState(true)
  const [emailUpdates, setEmailUpdates] = useState(false)
  const [language, setLanguage] = useState("English")
  const [day, setDay] = useState<number | null>(null)
  const filteredWages = useMemo(
    () =>
      wages.filter(
        (w) =>
          (wageStatus === "All statuses" || w.status === wageStatus) &&
          (worksite === "All worksites" || w.worksite === worksite) &&
          (!dateFrom || w.date >= dateFrom) &&
          (!dateTo || w.date <= dateTo),
      ),
    [wageStatus, worksite, dateFrom, dateTo],
  )
  const totalEarned = wages.reduce((sum, w) => sum + w.net, 0),
    totalPaid = wages
      .filter((w) => w.status === "Paid")
      .reduce((sum, w) => sum + w.net, 0)
  const filteredSchemes = schemes.filter(
    (s) =>
      (schemeCategory === "All schemes" || s.category === schemeCategory) &&
      `${s.name} ${s.provider} ${s.description}`
        .toLowerCase()
        .includes(schemeSearch.toLowerCase()) &&
      (schemeStatus === "All statuses" ||
        (schemeApplications[s.id] || s.status) === schemeStatus),
  )
  const filteredEmployment = employmentRecords.filter(
    (r) =>
      (employmentFilter === "All" || r.status === employmentFilter) &&
      `${r.role} ${r.contractor} ${r.worksite}`
        .toLowerCase()
        .includes(employmentSearch.toLowerCase()),
  )
  const visibleSkills = skills.filter(
    (s) =>
      skillFilter === "All skills" ||
      (skillFilter === "Verified"
        ? s.status === "Verified"
        : s.status !== "Verified"),
  )
  const setWageFilter = (fn: () => void) => {
    fn()
    setWagePage(1)
  }
  const uploadDocument = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      notify("Choose a document smaller than 5 MB.")
      return
    }
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
      notify("Choose a PDF, JPG or PNG document.")
      return
    }
    setDocuments([
      ...documents,
      { name: file.name, type: "Uploaded document", status: "Submitted" },
    ])
    notify(
      "Document added to this session. It has not been sent for official verification.",
    )
  }
  const exportWages = () => {
    const rows = [
      "Period,Worksite,Days,Hours,Gross,Deductions,Net,Status,Payment date",
      ...filteredWages.map((w) =>
        [
          w.period,
          w.worksite,
          w.days,
          w.hours,
          w.gross,
          w.deductions,
          w.net,
          w.status,
          w.paymentDate,
        ].join(","),
      ),
    ]
    const url = URL.createObjectURL(
      new Blob([rows.join("\n")], { type: "text/csv" }),
    )
    const a = document.createElement("a")
    a.href = url
    a.download = "Pehchaan-wage-records.csv"
    a.click()
    URL.revokeObjectURL(url)
    notify("Your filtered wage statement has been downloaded.")
  }
  const wageCards = (records: Wage[]) =>
    records.map((w) => (
      <article className="mobile-wage-card" key={w.id}>
        <div>
          <Text as="h3" variant="h4">
            {w.period}
          </Text>
          <Badge>{w.status}</Badge>
        </div>
        <Text variant="body-small">{w.worksite}</Text>
        <DetailList
          items={[
            ["Days / Hours", `${w.days} days · ${w.hours} hrs`],
            ["Gross amount", money(w.gross)],
            ["Deductions", money(w.deductions)],
            ["Net amount", <strong>{money(w.net)}</strong>],
            ["Payment date", w.paymentDate],
          ]}
        />
        <SectionLink onClick={() => setSelectedWage(w)}>
          View payment details
        </SectionLink>
      </article>
    ))
  return (
    <>
      {page === "Dashboard" && (
        <>
          <PageHeading
            title={`Namaste, ${profile.name.split(" ")[0]}`}
            description="Your work matters. Here's your progress, all in one place."
            action={
              <span className="date-pill">
                <Icon name="calendar" size={16} /> Wednesday, 25 June 2025
              </span>
            }
          />
          <div className="dashboard-hero-grid">
            <section className="welcome-banner">
              <div className="welcome-copy">
                <Text variant="label" className="eyebrow">
                  ONE IDENTITY. MANY POSSIBILITIES.
                </Text>
                <Text as="h2" variant="display">
                  Your identity.
                  <br />
                  Your work.
                  <br />
                  <span>Your future.</span>
                </Text>
                <Text variant="body-small">
                  A trusted record of the person behind every day of work.
                </Text>
                <Button onClick={() => navigate("Profile")} endIcon="arrow">
                  View my profile
                </Button>
              </div>
              <div className="welcome-image">
                <img
                  src="/images/construction-workers.jpg"
                  alt="Construction workers building together in India"
                />
                <span>
                  <Icon name="shield" size={16} /> Built around you.
                </span>
              </div>
            </section>
            <IDCard
              name={profile.name}
              id={profile.id}
              status={profile.verified ? "Verified" : "Pending"}
              onCopy={copyID}
            />
          </div>
          <div className="stat-grid">
            <StatCard
              label="Days worked this month"
              value="24"
              note="Of 26 working days"
              icon="calendar"
            />
            <StatCard
              label="Earnings this month"
              value="₹19,000"
              note="After ₹200 in deductions"
              icon="wallet"
              tone="success"
            />
            <StatCard
              label="Verified skills"
              value={String(
                skills.filter((s) => s.status === "Verified").length,
              ).padStart(2, "0")}
              note="Experience, recognised"
              icon="skill"
              tone="warning"
            />
            <StatCard
              label="Schemes to explore"
              value="06"
              note="Support for you & your family"
              icon="shield"
            />
          </div>
          <div className="dashboard-lower">
            <div className="stack">
              <Card
                title="Your current employment"
                action={
                  <SectionLink onClick={() => navigate("Employment")}>
                    View history
                  </SectionLink>
                }
              >
                <div className="employment-feature">
                  <span className="feature-icon">
                    <Icon name="building" size={28} />
                  </span>
                  <div>
                    <Text as="h3" variant="h3">
                      Mumbai Site
                    </Text>
                    <Text variant="body-small">ABC Construction</Text>
                    <span className="location-note">
                      <Icon name="location" size={14} /> Mumbai, Maharashtra
                    </span>
                  </div>
                  <Badge>Active</Badge>
                </div>
                <div className="employment-info">
                  <div>
                    <Text variant="caption">YOUR ROLE</Text>
                    <strong>Mason</strong>
                  </div>
                  <div>
                    <Text variant="caption">DAILY WAGE</Text>
                    <strong>
                      ₹800 <small>/ day</small>
                    </strong>
                  </div>
                  <div>
                    <Text variant="caption">STARTED ON</Text>
                    <strong>Jan 2025</strong>
                  </div>
                </div>
                <div className="card-bottom success-note">
                  <Icon name="check" size={16} />
                  <span>Today's attendance is marked</span>
                  <SectionLink
                    onClick={() => setSelectedEmployment(employmentRecords[0])}
                  >
                    View details
                  </SectionLink>
                </div>
              </Card>
              <Card
                title="Recent wage records"
                action={
                  <SectionLink onClick={() => navigate("Wages")}>
                    View all wages
                  </SectionLink>
                }
              >
                <div className="recent-wages">
                  {wages.slice(0, 3).map((w) => (
                    <Button
                      variant="ghost"
                      key={w.id}
                      className="recent-wage"
                      onClick={() => setSelectedWage(w)}
                    >
                      <span className="wage-icon">
                        <Icon name="wallet" size={20} />
                      </span>
                      <div>
                        <strong>{w.period}</strong>
                        <span>{w.worksite}</span>
                      </div>
                      <div>
                        <strong>{money(w.net)}</strong>
                        <Badge>{w.status}</Badge>
                      </div>
                      <Icon name="chevron" size={16} />
                    </Button>
                  ))}
                </div>
              </Card>
            </div>
            <div className="stack">
              <Card
                title="Your skills, recognised"
                action={
                  <SectionLink onClick={() => navigate("Skills")}>
                    Manage
                  </SectionLink>
                }
              >
                <div className="skill-preview">
                  {skills.slice(0, 3).map((s) => (
                    <div key={s.name}>
                      <span className="mini-skill">
                        <Icon name="skill" size={16} />
                      </span>
                      <div>
                        <strong>{s.name}</strong>
                        <span>{s.proficiency}</span>
                      </div>
                      <Badge>{s.status}</Badge>
                    </div>
                  ))}
                </div>
              </Card>
              <section className="welfare-callout">
                <span className="feature-icon">
                  <Icon name="shield" size={24} />
                </span>
                <Text as="h3" variant="h3">
                  More support.
                  <br />
                  More peace of mind.
                </Text>
                <Text variant="body-small">
                  Discover welfare schemes that may support your health, family
                  and future.
                </Text>
                <SectionLink onClick={() => navigate("Schemes")}>
                  Explore government schemes
                </SectionLink>
              </section>
            </div>
          </div>
        </>
      )}
      {page === "Profile" && (
        <>
          <PageHeading
            title="My profile"
            description="Your experience. Your identity. Always with you."
            action={
              <Button
                variant="secondary"
                icon="identity"
                onClick={() => {
                  setEditProfile(profile)
                  setModal("Edit profile")
                }}
              >
                Edit profile
              </Button>
            }
          />
          <Card className="profile-overview">
            <Avatar name={profile.name} size="large" />
            <div>
              <Text as="h2" variant="h2">
                {profile.name}
              </Text>
              <div className="inline-meta">
                <span>
                  {profile.role} · {profile.experience} years of experience
                </span>
                <Badge>{profile.verified ? "Verified" : "Pending"}</Badge>
              </div>
              <span className="location-note">
                <Icon name="location" size={15} />
                {profile.city}, {profile.state}
              </span>
            </div>
            <div className="profile-id">
              <Text variant="caption">PEHCHAAN ID</Text>
              <strong>{profile.id}</strong>
              <Button
                variant="ghost"
                icon="copy"
                onClick={() => copyID(profile.id)}
              >
                Copy ID
              </Button>
            </div>
          </Card>
          <div className="profile-grid">
            <Card title="Personal information">
              <DetailList
                items={[
                  ["Full name", profile.name],
                  [
                    "Date of birth",
                    profile.dob
                      ? new Date(profile.dob + "T00:00:00").toLocaleDateString(
                          "en-IN",
                          { day: "numeric", month: "long", year: "numeric" },
                        )
                      : "Not added",
                  ],
                  ["Gender", profile.gender],
                  ["Phone", `+91 ${profile.phone}`],
                  ["Email", profile.email || "Not added"],
                ]}
              />
            </Card>
            <Card title="Address">
              <DetailList
                items={[
                  ["Address", profile.address],
                  ["City", profile.city],
                  ["State", profile.state],
                  ["Postal code", profile.postal],
                ]}
              />
            </Card>
            <Card title="Work information">
              <DetailList
                items={[
                  ["Current role", profile.role],
                  ["Work type", profile.workType],
                  ["Experience", `${profile.experience} years`],
                  ["Employment status", <Badge>Active</Badge>],
                ]}
              />
            </Card>
            <Card
              title="Skills & proficiency"
              action={
                <SectionLink onClick={() => navigate("Skills")}>
                  Manage skills
                </SectionLink>
              }
            >
              <div className="skill-preview">
                {skills.map((s) => (
                  <div key={s.name}>
                    <div>
                      <strong>{s.name}</strong>
                      <span>{s.proficiency}</span>
                    </div>
                    <Badge>{s.status}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
          <Card
            title="My documents"
            action={
              <Button
                variant="ghost"
                icon="plus"
                onClick={() => setModal("Upload a document")}
              >
                Add document
              </Button>
            }
          >
            <div className="document-list">
              {documents.map((d, i) => (
                <div key={i}>
                  <span className="feature-icon">
                    <Icon name="document" />
                  </span>
                  <div>
                    <strong>{d.type}</strong>
                    <span>{d.name}</span>
                  </div>
                  <Badge>{d.status}</Badge>
                  <IconButton
                    icon="eye"
                    label={`View ${d.type}`}
                    onClick={() => setModal(`Document: ${d.name}`)}
                  />
                </div>
              ))}
            </div>
            <div className="card-bottom">
              <Icon name="shield" size={16} />
              <Text variant="caption">
                Demo document metadata only. No files are uploaded to a server.
              </Text>
            </div>
          </Card>
        </>
      )}
      {page === "Skills" && (
        <>
          <PageHeading
            title="My skills"
            description="Make your experience visible. Build a stronger work profile."
            action={
              <Button
                icon="plus"
                onClick={() => {
                  setSkillName("")
                  setModal("Add a skill")
                }}
              >
                Add Skill
              </Button>
            }
          />
          <Alert title="Your skills tell your story">
            Verified skills are confirmed by a contractor or administrator. New
            skills are not automatically verified.
          </Alert>
          <Card>
            <div className="table-toolbar">
              <Tabs
                items={["All skills", "Verified", "Unverified"]}
                value={skillFilter}
                onChange={setSkillFilter}
                counts={{
                  "All skills": skills.length,
                  Verified: skills.filter((s) => s.status === "Verified")
                    .length,
                  Unverified: skills.filter((s) => s.status !== "Verified")
                    .length,
                }}
              />
              <Text variant="caption">{visibleSkills.length} skills</Text>
            </div>
            <div className="skills-grid">
              {visibleSkills.map((s) => (
                <article className="skill-card" key={s.name}>
                  <div>
                    <span
                      className={`feature-icon ${
                        s.status === "Verified" ? "" : "feature-neutral"
                      }`}
                    >
                      <Icon name="skill" size={24} />
                    </span>
                    <Badge>{s.status}</Badge>
                  </div>
                  <Text as="h3" variant="h3">
                    {s.name}
                  </Text>
                  <Text variant="body-small">{s.category}</Text>
                  <div className="proficiency">
                    <span>Proficiency</span>
                    <strong>{s.proficiency}</strong>
                  </div>
                  <div
                    className={`proficiency-bars level-${["Beginner", "Intermediate", "Advanced", "Expert"].indexOf(s.proficiency) + 1}`}
                  >
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className="skill-card-foot">
                    <Icon
                      name={s.status === "Verified" ? "shield" : "help"}
                      size={15}
                    />
                    <span>
                      {s.status === "Verified"
                        ? "Verified by your contractor"
                        : s.status === "Pending"
                          ? "Verification is pending"
                          : "Self-declared skill"}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </Card>
        </>
      )}
      {page === "Employment" && (
        <>
          <PageHeading
            title="Employment history"
            description="A clear, trusted record of every place you have worked."
          />
          <div className="stat-grid three">
            <StatCard label="Total work records" value="04" icon="work" />
            <StatCard
              label="Active employment"
              value="01"
              note="Your current worksite"
              icon="building"
              tone="success"
            />
            <StatCard
              label="Verified records"
              value="03"
              note="Confirmed by contractors"
              icon="shield"
            />
          </div>
          <Card>
            <div className="table-toolbar">
              <Tabs
                items={["All", "Active", "Completed"]}
                value={employmentFilter}
                onChange={setEmploymentFilter}
              />
              <Field
                label="Search employment"
                className="compact-search"
                icon="search"
                placeholder="Search role or worksite"
                value={employmentSearch}
                onChange={(e) => setEmploymentSearch(e.target.value)}
              />
            </div>
            <div className="table-scroll employment-table">
              <table>
                <thead>
                  <tr>
                    <th>Role & worksite</th>
                    <th>Contractor</th>
                    <th>Start date</th>
                    <th>End date</th>
                    <th>Status</th>
                    <th>Verification</th>
                    <th>
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployment.map((r) => (
                    <tr key={r.id}>
                      <td className="timeline-cell">
                        <i />
                        <strong>{r.role}</strong>
                        <span>{r.worksite}</span>
                      </td>
                      <td>{r.contractor}</td>
                      <td>{r.start}</td>
                      <td>{r.end}</td>
                      <td>
                        <Badge>{r.status}</Badge>
                      </td>
                      <td>
                        <Badge>{r.verification}</Badge>
                      </td>
                      <td>
                        <IconButton
                          icon="chevron"
                          label={`Open ${r.worksite} record`}
                          onClick={() => setSelectedEmployment(r)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mobile-records">
              {filteredEmployment.map((r) => (
                <article className="mobile-employment" key={r.id}>
                  <div className="record-heading">
                    <Text as="h3" variant="h4">
                      {r.role}
                    </Text>
                    <Badge>{r.status}</Badge>
                  </div>
                  <Text variant="body-small">{r.contractor}</Text>
                  <Text variant="caption">
                    {r.worksite} · {r.start} – {r.end}
                  </Text>
                  <div className="record-heading">
                    <Badge>{r.verification}</Badge>
                    <SectionLink onClick={() => setSelectedEmployment(r)}>
                      View details
                    </SectionLink>
                  </div>
                </article>
              ))}
            </div>
            {!filteredEmployment.length && <EmptyState />}
            <div className="card-bottom">
              <Icon name="shield" size={16} />
              <Text variant="caption">
                Employment verification reflects the status of each individual
                record.
              </Text>
            </div>
          </Card>
        </>
      )}
      {page === "Wages" && (
        <>
          <PageHeading
            title="Wages & payments"
            description="Understand what you've earned, what's paid, and what's still due."
            action={
              <Button variant="secondary" icon="download" onClick={exportWages}>
                Download statement
              </Button>
            }
          />
          <div className="stat-grid three">
            <StatCard
              label="Total earned · net"
              value={money(totalEarned)}
              note="Across all recorded periods"
              icon="wallet"
            />
            <StatCard
              label="Paid"
              value={money(totalPaid)}
              note="Confirmed payments"
              icon="check"
              tone="success"
            />
            <StatCard
              label="Pending"
              value={money(totalEarned - totalPaid)}
              note="Awaiting payment"
              icon="calendar"
              tone="warning"
            />
          </div>
          <Card title="Wage records">
            <div className="wage-filters">
              <Field
                label="From date"
                type="date"
                value={dateFrom}
                onChange={(e) =>
                  setWageFilter(() => setDateFrom(e.target.value))
                }
              />
              <Field
                label="To date"
                type="date"
                min={dateFrom || undefined}
                value={dateTo}
                onChange={(e) => setWageFilter(() => setDateTo(e.target.value))}
              />
              <Select
                label="Payment status"
                options={["All statuses", "Paid", "Pending", "Processing"]}
                value={wageStatus}
                onChange={(e) =>
                  setWageFilter(() => setWageStatus(e.target.value))
                }
              />
              <Select
                label="Worksite"
                options={[
                  "All worksites",
                  "Mumbai Site",
                  "Green Valley Apartments",
                ]}
                value={worksite}
                onChange={(e) =>
                  setWageFilter(() => setWorksite(e.target.value))
                }
              />
              <Button
                variant="ghost"
                onClick={() => {
                  setDateFrom("")
                  setDateTo("")
                  setWageStatus("All statuses")
                  setWorksite("All worksites")
                  setWagePage(1)
                }}
              >
                Reset
              </Button>
            </div>
            {dateFrom && dateTo && dateTo < dateFrom && (
              <Alert tone="error">
                The end date must be on or after the start date.
              </Alert>
            )}
            <div className="table-scroll wage-table">
              <table>
                <thead>
                  <tr>
                    <th>Period / worksite</th>
                    <th>Days / hrs</th>
                    <th>Gross</th>
                    <th>Deductions</th>
                    <th>Net amount</th>
                    <th>Status</th>
                    <th>Payment date</th>
                    <th>
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWages
                    .slice((wagePage - 1) * 4, wagePage * 4)
                    .map((w) => (
                      <tr key={w.id}>
                        <td>
                          <strong>{w.period}</strong>
                          <span>{w.worksite}</span>
                        </td>
                        <td>
                          {w.days} days<span>{w.hours} hrs</span>
                        </td>
                        <td>{money(w.gross)}</td>
                        <td className={w.deductions ? "deduction" : ""}>
                          {money(w.deductions)}
                        </td>
                        <td>
                          <strong>{money(w.net)}</strong>
                        </td>
                        <td>
                          <Badge>{w.status}</Badge>
                        </td>
                        <td>{w.paymentDate}</td>
                        <td>
                          <IconButton
                            icon="chevron"
                            label={`View wages for ${w.period}`}
                            onClick={() => setSelectedWage(w)}
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <div className="mobile-records">
              {wageCards(filteredWages.slice((wagePage - 1) * 4, wagePage * 4))}
            </div>
            {!filteredWages.length ? (
              <EmptyState title="No wage records for these filters" />
            ) : (
              <Pagination
                page={wagePage}
                totalPages={Math.ceil(filteredWages.length / 4)}
                onChange={setWagePage}
                total={filteredWages.length}
              />
            )}
            <div className="card-bottom">
              <Icon name="help" size={16} />
              <Text variant="caption">
                Net amount = gross earnings − deductions. Open a record to see
                the breakdown.
              </Text>
            </div>
          </Card>
        </>
      )}
      {page === "Schemes" && (
        <>
          <PageHeading
            title="Government schemes"
            description="Discover support for your health, your family, and your future."
            action={
              <Button
                variant="secondary"
                icon="help"
                onClick={() => setModal("Scheme support")}
              >
                Need help?
              </Button>
            }
          />
          <section className="schemes-intro">
            <div>
              <span className="intro-icon">
                <Icon name="shield" size={28} />
              </span>
              <div>
                <Text variant="label" className="eyebrow">
                  INFORMATION YOU CAN TRUST
                </Text>
                <Text as="h2" variant="h2">
                  A little support. A stronger tomorrow.
                </Text>
                <Text variant="body-small">
                  Understand your options, check the requirements, and take the
                  next step with confidence.
                </Text>
              </div>
            </div>
            <div className="scheme-intro-stat">
              <strong>06</strong>
              <span>schemes to explore</span>
            </div>
          </section>
          <Alert title="Illustrative scheme information — not an eligibility decision">
            This prototype is not connected to government APIs. Statuses are
            examples. Confirm benefits, eligibility and current rules on the
            official scheme website.
          </Alert>
          <div className="scheme-controls">
            <Field
              label="Search schemes"
              icon="search"
              placeholder="Search by scheme, benefit or provider"
              value={schemeSearch}
              onChange={(e) => setSchemeSearch(e.target.value)}
            />
            <Select
              label="Application status"
              options={[
                "All statuses",
                "Information",
                "Eligible",
                "Application Started",
                "Under Review",
                "Approved",
                "Not Eligible",
              ]}
              value={schemeStatus}
              onChange={(e) => setSchemeStatus(e.target.value)}
            />
          </div>
          <div className="scheme-category-row">
            <Tabs
              items={[
                "All schemes",
                "Insurance",
                "Healthcare",
                "Worker Welfare",
                "Financial Support",
                "Training",
              ]}
              value={schemeCategory}
              onChange={setSchemeCategory}
            />
            <Text variant="caption">
              {filteredSchemes.length}{" "}
              {filteredSchemes.length === 1 ? "scheme" : "schemes"}
            </Text>
          </div>
          <div className="schemes-grid">
            {filteredSchemes.map((s) => (
              <Card className="scheme-card" key={s.id}>
                <div className="scheme-card-top">
                  <span
                    className={`scheme-icon category-${s.category.split(" ")[0].toLowerCase()}`}
                  >
                    <Icon name={s.icon} size={24} />
                  </span>
                  <div>
                    <Text variant="label">{s.category}</Text>
                    <Text variant="caption">{s.shortName}</Text>
                  </div>
                  <Badge>{schemeApplications[s.id] || s.status}</Badge>
                </div>
                <Text as="h2" variant="h3">
                  {s.name}
                </Text>
                <Text variant="caption" className="scheme-provider">
                  {s.provider}
                </Text>
                <Text variant="body-small" className="scheme-description">
                  {s.description}
                </Text>
                <div className="scheme-benefit">
                  <Icon name="check" size={16} />
                  <div>
                    <Text variant="label">Key benefits</Text>
                    <Text variant="body-small">{s.benefits}</Text>
                  </div>
                </div>
                <div className="scheme-eligibility">
                  <Text variant="label">Who can apply?</Text>
                  <Text variant="body-small">{s.eligibility}</Text>
                </div>
                <div className="scheme-card-footer">
                  <span>
                    <Icon name="document" size={14} /> Example status
                  </span>
                  <Button
                    variant="secondary"
                    endIcon="arrow"
                    onClick={() => setSelectedScheme(s)}
                  >
                    View Details
                  </Button>
                </div>
              </Card>
            ))}
          </div>
          {!filteredSchemes.length && (
            <Card>
              <EmptyState
                title="No schemes found"
                description="Try another keyword or category."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSchemeSearch("")
                      setSchemeStatus("All statuses")
                      setSchemeCategory("All schemes")
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </Card>
          )}
          <div className="scheme-help-strip">
            <Icon name="users" size={24} />
            <div>
              <Text as="h3" variant="h4">
                You don't have to figure it out alone.
              </Text>
              <Text variant="body-small">
                Your site coordinator can help you understand documents and the
                application process.
              </Text>
            </div>
            <SectionLink onClick={() => setModal("Scheme support")}>
              Get guidance
            </SectionLink>
          </div>
        </>
      )}
      {page === "Attendance" && (
        <>
          <PageHeading
            title="My attendance"
            description="Every working day counts. Keep track of yours."
          />
          <div className="stat-grid three">
            <StatCard
              label="Days present"
              value="24"
              icon="check"
              tone="success"
            />
            <StatCard label="Days absent" value="00" icon="calendar" />
            <StatCard
              label="Half days"
              value="00"
              icon="calendar"
              tone="warning"
            />
          </div>
          <Card
            title="June 2025 · Mumbai Site"
            action={<Badge>Verified</Badge>}
          >
            <div className="attendance-calendar">
              {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => (
                <span className="calendar-weekday" key={d}>
                  {d}
                </span>
              ))}
              {Array.from({ length: 6 }, (_, i) => (
                <span key={`b${i}`} />
              ))}
              {Array.from({ length: 30 }, (_, i) => (
                <Button
                  variant="ghost"
                  key={i}
                  className={`attendance-day ${
                    i < 25 ? (i % 7 === 0 ? "holiday" : "present") : ""
                  } ${i === 24 ? "current-day" : ""}`}
                  onClick={() => setDay(i + 1)}
                >
                  {i + 1}
                  <small>
                    {i < 25 ? (i % 7 === 0 ? "Holiday" : "Present") : ""}
                  </small>
                </Button>
              ))}
            </div>
            <div className="card-bottom">
              <Badge>Present</Badge>
              <span className="type-caption">
                Attendance is marked by your site supervisor.
              </span>
            </div>
          </Card>
        </>
      )}
      {page === "Notifications" && (
        <>
          <PageHeading
            title="Notifications"
            description="Important updates about your work and livelihood."
            action={
              <Button
                variant="secondary"
                icon="check"
                onClick={() => {
                  setNotificationRead(true)
                  notify("All notifications marked as read.")
                }}
              >
                Mark all as read
              </Button>
            }
          />
          <Card>
            <div className="notification-list">
              {[
                {
                  icon: "wallet",
                  title: "Your weekly wage has been paid",
                  desc: "₹4,800 received for 16–21 June at Mumbai Site.",
                  date: "24 June 2025",
                  target: "Wages",
                },
                {
                  icon: "shield",
                  title: "Your BOCW application is under review",
                  desc: "Illustrative status. Check your application on the official welfare board portal.",
                  date: "23 June 2025",
                  target: "Schemes",
                },
                {
                  icon: "skill",
                  title: "Your welding skill is verified",
                  desc: "Your contractor has confirmed your experience.",
                  date: "20 June 2025",
                  target: "Skills",
                },
              ].map((n) => (
                <Button
                  variant="ghost"
                  key={n.title}
                  className={`notification-row ${
                    notificationRead ? "read" : ""
                  }`}
                  onClick={() => navigate(n.target)}
                >
                  <span className="feature-icon">
                    <Icon name={n.icon as IconName} />
                  </span>
                  <div>
                    <strong>{n.title}</strong>
                    <Text variant="body-small">{n.desc}</Text>
                    <Text variant="caption">{n.date}</Text>
                  </div>
                  {!notificationRead && <i className="unread-dot" />}
                  <Icon name="chevron" size={18} />
                </Button>
              ))}
            </div>
          </Card>
        </>
      )}
      {page === "Settings" && (
        <>
          <PageHeading
            title="Settings"
            description="Make Pehchaan work better for you."
          />
          <div className="settings-grid">
            <Card title="Notifications">
              <div className="settings-content">
                <Toggle
                  label="SMS updates for wages and work"
                  checked={sms}
                  onChange={setSms}
                />
                <Toggle
                  label="Email updates for new opportunities"
                  checked={emailUpdates}
                  onChange={setEmailUpdates}
                />
                <Text variant="caption">
                  Preferences are saved for this session. No messages are sent
                  by this prototype.
                </Text>
              </div>
            </Card>
            <Card title="Language & accessibility">
              <div className="settings-content">
                <Select
                  label="Preferred language"
                  options={["English", "हिन्दी", "मराठी"]}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                />
                <Text variant="caption">
                  Language preference only. Full translated screens are planned.
                </Text>
                <Button
                  onClick={() =>
                    notify("Your preferences have been saved for this session.")
                  }
                >
                  Save preferences
                </Button>
              </div>
            </Card>
          </div>
          <Alert title="Your information belongs to you">
            This is an interactive prototype using example records. No live
            worker data or government connection is present.
          </Alert>
        </>
      )}
      {modal === "Edit profile" && (
        <Modal title="Edit your profile" wide onClose={() => setModal(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setProfile(editProfile)
              setModal(null)
              notify("Your profile has been updated for this session.")
            }}
          >
            <div className="form-grid">
              {([
                ["Full name", "name", "text"],
                ["Date of birth", "dob", "date"],
                ["Phone", "phone", "tel"],
                ["Email", "email", "email"],
                ["Address", "address", "text"],
                ["City", "city", "text"],
                ["State", "state", "text"],
                ["Postal code", "postal", "text"],
                ["Current role", "role", "text"],
                ["Experience (years)", "experience", "number"],
              ] as const).map(([label, key, type]) => (
                <Field
                  key={key}
                  label={label}
                  type={type}
                  required={key !== "email"}
                  value={editProfile[key]}
                  pattern={
                    key === "phone"
                      ? "[0-9]{10}"
                      : key === "postal"
                        ? "[0-9]{6}"
                        : undefined
                  }
                  min={type === "number" ? 0 : undefined}
                  onChange={(e) =>
                    setEditProfile({ ...editProfile, [key]: e.target.value })
                  }
                />
              ))}
              <Select
                label="Gender"
                options={["Male", "Female", "Non-binary", "Prefer not to say"]}
                value={editProfile.gender}
                onChange={(e) =>
                  setEditProfile({ ...editProfile, gender: e.target.value })
                }
              />
            </div>
            <div className="form-actions">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setModal(null)}
              >
                Cancel
              </Button>
              <Button type="submit" icon="check">
                Save changes
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "Add a skill" && (
        <Modal title="Add a skill" onClose={() => setModal(null)}>
          <Text variant="body-small">
            Tell us what you can do. New skills start as self-declared until
            verified.
          </Text>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const name = skillName.trim()
              if (!name) {
                notify("Enter a skill name.")
                return
              }
              if (
                skills.some((s) => s.name.toLowerCase() === name.toLowerCase())
              ) {
                notify("This skill is already on your profile.")
                return
              }
              setSkills([
                ...skills,
                {
                  name,
                  category: skillCategory,
                  proficiency,
                  status: "Not verified",
                },
              ])
              setModal(null)
              notify(
                "Your skill has been added. Verification is not automatic.",
              )
            }}
          >
            <Field
              label="Skill name"
              placeholder="For example, tile laying"
              required
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
            />
            <Select
              label="Category"
              options={[
                "Construction",
                "Metalwork",
                "Building services",
                "Other",
              ]}
              value={skillCategory}
              onChange={(e) => setSkillCategory(e.target.value)}
            />
            <Select
              label="Proficiency"
              options={["Beginner", "Intermediate", "Advanced", "Expert"]}
              value={proficiency}
              onChange={(e) => setProficiency(e.target.value)}
            />
            <div className="form-actions">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setModal(null)}
              >
                Cancel
              </Button>
              <Button type="submit" icon="plus">
                Add Skill
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "Upload a document" && (
        <Modal title="Add a document" onClose={() => setModal(null)}>
          <Alert>
            Only the file name is kept for this demo session. No document is
            uploaded or verified.
          </Alert>
          <FileUpload
            onFile={(file) => {
              uploadDocument(file)
              setModal(null)
            }}
          />
        </Modal>
      )}
      {modal?.startsWith("Document:") && (
        <Modal title="Document details" onClose={() => setModal(null)}>
          <Text as="h3" variant="h4">
            {modal.replace("Document: ", "")}
          </Text>
          <Alert title="Protected document placeholder">
            This prototype does not store file contents. Document preview and
            secure storage will be connected in the production platform.
          </Alert>
        </Modal>
      )}
      {modal === "Scheme support" && (
        <Modal
          title="A little guidance, every step of the way"
          onClose={() => setModal(null)}
        >
          <Text variant="body">
            Speak to your site coordinator or visit a Common Service Centre for
            help with welfare applications.
          </Text>
          <DetailList
            items={[
              [
                "Before you apply",
                "Confirm eligibility on the official portal",
              ],
              ["Keep ready", "Identity, work records and bank details"],
              [
                "Need local support?",
                "Ask your contractor or site coordinator",
              ],
            ]}
          />
          <Alert>
            No application is submitted through Pehchaan in this prototype.
            Never share passwords or OTPs with anyone.
          </Alert>
        </Modal>
      )}
      {selectedEmployment && (
        <Modal
          title="Employment record"
          onClose={() => setSelectedEmployment(null)}
        >
          <div className="record-heading">
            <Text as="h3" variant="h3">
              {selectedEmployment.role}
            </Text>
            <Badge>{selectedEmployment.status}</Badge>
          </div>
          <DetailList
            items={[
              ["Contractor", selectedEmployment.contractor],
              ["Worksite", selectedEmployment.worksite],
              ["Location", selectedEmployment.city],
              ["Start date", selectedEmployment.start],
              ["End date", selectedEmployment.end],
              ["Daily wage", money(selectedEmployment.wage)],
              ["Supervisor", selectedEmployment.supervisor],
              [
                "Verification",
                <Badge>{selectedEmployment.verification}</Badge>,
              ],
            ]}
          />
          <Text variant="body-small">{selectedEmployment.description}</Text>
        </Modal>
      )}
      {selectedWage && (
        <Modal
          title="Your wage breakdown"
          onClose={() => setSelectedWage(null)}
        >
          <div className="record-heading">
            <Text as="h3" variant="h4">
              {selectedWage.period}
            </Text>
            <Badge>{selectedWage.status}</Badge>
          </div>
          <Text variant="body-small">{selectedWage.worksite}</Text>
          <DetailList
            items={[
              ["Days worked", String(selectedWage.days)],
              ["Hours worked", `${selectedWage.hours} hours`],
              ["Gross amount", money(selectedWage.gross)],
              ["Deductions", money(selectedWage.deductions)],
              ["Net amount", <strong>{money(selectedWage.net)}</strong>],
              ["Payment date", selectedWage.paymentDate],
              [
                "Payment method",
                selectedWage.status === "Paid"
                  ? "Bank transfer"
                  : "Not paid yet",
              ],
            ]}
          />
          {selectedWage.deductions > 0 && (
            <Alert title="Deduction explanation">
              ₹200 recorded as an advance recovery by your contractor. Contact
              your site coordinator if this is incorrect.
            </Alert>
          )}
          <Text variant="caption">
            All wage records in this prototype are illustrative.
          </Text>
        </Modal>
      )}
      {selectedScheme && (
        <Modal
          title={selectedScheme.name}
          wide
          onClose={() => setSelectedScheme(null)}
        >
          <div className="record-heading">
            <Text variant="body-small">{selectedScheme.provider}</Text>
            <Badge>
              {schemeApplications[selectedScheme.id] || selectedScheme.status}
            </Badge>
          </div>
          <Text variant="body">{selectedScheme.description}</Text>
          <div className="scheme-modal-section">
            <Text as="h3" variant="h4">
              Benefits
            </Text>
            <Text variant="body-small">{selectedScheme.benefits}</Text>
          </div>
          <div className="scheme-modal-section">
            <Text as="h3" variant="h4">
              Eligibility summary
            </Text>
            <Text variant="body-small">{selectedScheme.eligibility}</Text>
          </div>
          <div className="scheme-modal-section">
            <Text as="h3" variant="h4">
              Documents you may need
            </Text>
            <ul className="document-checklist">
              {selectedScheme.documents.map((d) => (
                <li key={d}>
                  <Icon name="check" size={16} />
                  {d}
                </li>
              ))}
            </ul>
          </div>
          <Alert title="Always check the official source">
            Rules and availability may change. Example statuses are not a
            government decision; this app does not submit applications.
          </Alert>
          <div className="form-actions">
            <Button
              variant="secondary"
              onClick={() => {
                schemeApplications[selectedScheme.id]
                  ? setSchemeApplications(
                      Object.fromEntries(
                        Object.entries(schemeApplications).filter(
                          ([key]) => key !== selectedScheme.id,
                        ),
                      ),
                    )
                  : setSchemeApplications({
                      ...schemeApplications,
                      [selectedScheme.id]: "Application Started",
                    })
                notify(
                  "Demo interest status updated. No application has been submitted.",
                )
              }}
            >
              {schemeApplications[selectedScheme.id]
                ? "Reset demo status"
                : "Save my interest"}
            </Button>
            <Button
              endIcon="arrow"
              onClick={() =>
                window.open(
                  selectedScheme.website,
                  "_blank",
                  "noopener,noreferrer",
                )
              }
              aria-label="Official scheme website (opens in a new tab)"
            >
              Official scheme website
            </Button>
          </div>
        </Modal>
      )}
      {day !== null && (
        <Modal
          title={`Attendance · ${day} June 2025`}
          onClose={() => setDay(null)}
        >
          <Text variant="body-small">Mumbai Site · ABC Construction</Text>
          <DetailList
            items={[
              [
                "Status",
                day > 25 ? (
                  "Not recorded"
                ) : day % 7 === 1 ? (
                  "Weekly holiday"
                ) : (
                  <Badge>Present</Badge>
                ),
              ],
              ["Shift", day > 25 ? "Upcoming" : "9:00 AM – 6:00 PM"],
              ["Source", "Illustrative supervisor record"],
            ]}
          />
          <Alert>
            If a record looks incorrect, contact your site supervisor.
          </Alert>
        </Modal>
      )}
    </>
  )
}
