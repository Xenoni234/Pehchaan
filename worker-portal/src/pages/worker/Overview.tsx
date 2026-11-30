import { useEffect, useState } from "react"
import { useNavigate, useOutletContext } from "react-router-dom"
import { Icon } from "../../components/AppUI"
import { IdentityCard, identityText } from "../../components/shared/IdentityCard"
import { EmploymentCard } from "../../components/shared/EmploymentCard"
import { PaymentList, toPaymentItems } from "../../components/shared/PaymentList"
import { EmploymentService, type EmploymentDto } from "../../data/services/employmentService"
import { wageService, type WageRecord } from "../../data/services/wageService"
import { AttendanceService, type AttendanceDto } from "../../data/services/attendanceService"
import { skillService } from "../../data/services/skillService"
import { schemeService } from "../../data/services/schemeService"
import { SectionHead } from "../../components/AppUI"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { sitePhoto } from "../../data/mockData"

export default function Overview() {
  const navigate = useNavigate()
  const { language, setModal, notify, profile, showEmployment, t } = useOutletContext<WorkerContextType>()
  const emergencyContact = profile?.emergencyName ? { name: profile.emergencyName, phone: profile.emergencyPhone ?? "" } : null
  const [employments, setEmployments] = useState<EmploymentDto[] | null>(null)
  const [wages, setWages] = useState<WageRecord[]>([])
  const [attendance, setAttendance] = useState<AttendanceDto[]>([])
  const [verifiedSkills, setVerifiedSkills] = useState<number | null>(null)
  const [schemeCount, setSchemeCount] = useState<number | null>(null)

  useEffect(() => {
    // Each panel loads independently so one failing API doesn't blank the whole page.
    EmploymentService.getMyEmployments().then((r) => setEmployments(r.employments)).catch(() => setEmployments([]))
    wageService.getMyWages().then((r) => setWages(r.wages)).catch(() => {})
    AttendanceService.getMyAttendance().then((r) => setAttendance(r.attendance)).catch(() => {})
    skillService.getMySkills().then((r) => setVerifiedSkills(r.skills.filter((s) => s.verificationStatus === "VERIFIED").length)).catch(() => setVerifiedSkills(0))
    schemeService.getMySchemes().then((r) => setSchemeCount(r.schemes.length)).catch(() => setSchemeCount(0))
  }, [])

  const now = new Date()
  const thisMonth = (d: string) => {
    const x = new Date(d)
    return x.getFullYear() === now.getFullYear() && x.getMonth() === now.getMonth()
  }
  const daysThisMonth = attendance.filter((a) => a.status === "PRESENT" && thisMonth(a.attendanceDate)).length
  const earnedThisMonth = wages.filter((w) => thisMonth(w.periodEnd)).reduce((s, w) => s + Number(w.netAmount), 0)
  const currentJob = employments?.find((e) => e.status === "ACTIVE") ?? null
  const dailyWage = currentJob?.wageAmount
  const pad = (n: number | null) => (n === null ? "—" : String(n).padStart(2, "0"))

  const go = (next: string) => {
    navigate(`/${next.replace(/\s+/g, '-').toLowerCase()}`)
  }

  const download = () => {
    const blob = new Blob(
      [
        identityText(profile),
      ],
      { type: "text/plain" },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `Pehchaan-${(profile?.name || "ID").replace(/\s+/g, "-")}.txt`
    a.click()
    URL.revokeObjectURL(url)
    notify("Your identity details have been downloaded.")
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow">YOUR WORKER WORKSPACE</div>
          <h1>
            {language === "English" ? `Namaste${profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}` : `नमस्ते${profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}`}{" "}
            <span className="greeting-dot" />
          </h1>
          <p>{t("Here's a look at your work, your progress, and what's next.")}</p>
        </div>
        <div className="date-label">
          <Icon name="calendar" size={16} />
          <span>{now.toLocaleDateString(language === "English" ? "en-IN" : "hi-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
        </div>
      </div>
      <section className="hero-banner">
        <div className="hero-copy">
          <span className="eyebrow">BUILT AROUND YOU</span>
          <h2>
            Your identity.
            <br />
            Your work. <span>Your future.</span>
          </h2>
          <p>Every day of work matters. So does the person behind it.</p>
          <button className="primary-button" onClick={() => go("My identity")}>
            View my Pehchaan
            <Icon name="arrow" size={17} />
          </button>
        </div>
        <div className="hero-image">
          <img
            src={sitePhoto}
            alt="Indian construction workers building a new home"
          />
          <div className="photo-caption">
            <Icon name="shield" size={17} />
            <span>Recognising work. Respecting people.</span>
          </div>
        </div>
      </section>
      <div className="stats-grid">
        {[
          {
            icon: "work",
            label: t("Days worked this month"),
            value: pad(daysThisMonth),
            note: "Days marked present",
            tone: "blue",
          },
          {
            icon: "wallet",
            label: t("Earnings this month"),
            value: `₹${earnedThisMonth.toLocaleString("en-IN")}`,
            note: dailyWage ? `₹${dailyWage} daily wage` : "From your wage records",
            tone: "green",
          },
          {
            icon: "skill",
            label: t("Verified skills"),
            value: pad(verifiedSkills),
            note: "Your experience, recognised",
            tone: "orange",
          },
          {
            icon: "shield",
            label: t("Welfare schemes for you"),
            value: pad(schemeCount),
            note: "Support for you & your family",
            tone: "purple",
          },
        ].map((stat, i) => (
          <button
            className="stat-card"
            key={stat.label}
            onClick={() =>
              go(
                [
                  "Attendance",
                  "Wages & payments",
                  "Skills & certificates",
                  "Welfare schemes",
                ][i],
              )
            }
          >
            <span className={`stat-icon ${stat.tone}`}>
              <Icon name={stat.icon as any} size={19} />
            </span>
            <span className="stat-label">{stat.label}</span>
            <strong>{stat.value}</strong>
            <span className="stat-note">{stat.note}</span>
          </button>
        ))}
      </div>
      <div className="dashboard-columns">
        <div className="main-column">
          <section className="panel">
            <SectionHead
              title={t("Your current employment")}
              link="View all"
              onClick={() => go("Employment")}
            />
            {employments === null ? (
              <p style={{ padding: "20px" }}>Loading…</p>
            ) : currentJob ? (
              <EmploymentCard
                employment={currentJob}
                onViewDetails={() => showEmployment(currentJob)}
                markedToday={attendance.some((a) => a.attendanceDate === new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()) && a.worksiteName === currentJob.projectName)}
              />
            ) : (
              <div className="empty-state">
                <Icon name="work" />
                <h3>No active employment</h3>
                <p>When a contractor adds you to their workforce, it will appear here.</p>
              </div>
            )}
          </section>
          <section className="panel payments-panel">
            <SectionHead
              title={t("Recent payments")}
              link="View all payments"
              onClick={() => go("Wages & payments")}
            />
            <PaymentList filter="All payments" isOverview={true} items={toPaymentItems(wages.slice(0, 3))} />
            <div className="secure-note">
              <Icon name="shield" size={14} /> Your wage records are secure and
              always available.
            </div>
          </section>
          <section className="opportunity-strip">
            <span className="opportunity-icon">
              <Icon name="opportunity" size={25} />
            </span>
            <div>
              <h3>A little learning. A bigger future.</h3>
              <p>
                Explore training and work opportunities matched to your skills.
              </p>
            </div>
            <button className="text-link" onClick={() => go("Opportunities")}>
              Explore
              <Icon name="arrow" size={17} />
            </button>
          </section>
        </div>
        <div className="side-column">
          <section className="panel identity-panel">
            <SectionHead title={t("Your Pehchaan")} />
            <IdentityCard profile={profile} />
            <div className="identity-actions">
              <button onClick={download}>
                <Icon name="download" size={16} /> Download ID
              </button>
              <button onClick={() => setModal("Share your Pehchaan")}>
                <Icon name="share" size={16} /> Share ID
              </button>
            </div>
          </section>
          <section className="profile-progress">
            <div className="progress-heading">
              <span className="progress-icon">
                <Icon name="identity" size={19} />
              </span>
              <h3>A stronger profile, more possibilities</h3>
            </div>
            <div className="progress-label">
              <span>
                {emergencyContact
                  ? "Your profile is complete"
                  : "Your profile is almost complete"}
              </span>
              <strong>{emergencyContact ? "100%" : "85%"}</strong>
            </div>
            <div
              className={`progress-bar ${emergencyContact ? "complete" : ""}`}
            >
              <span />
            </div>
            <p>
              {emergencyContact
                ? `Emergency contact: ${emergencyContact.name}. You're ready for more possibilities.`
                : "Add your emergency contact to complete your profile."}
            </p>
            <button
              className="text-link"
              onClick={() => setModal("Complete your profile")}
            >
              {emergencyContact ? "Update contact" : "Complete profile"}
              <Icon name="arrow" size={16} />
            </button>
          </section>
          <div className="help-note">
            <Icon name="help" size={21} />
            <div>
              <strong>We're here to help</strong>
              <p>Need a hand? Talk to our support team.</p>
              <button
                className="text-link"
                onClick={() => setModal("Pehchaan support")}
              >
                Get support
                <Icon name="arrow" size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
