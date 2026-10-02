import { useNavigate, useOutletContext } from "react-router-dom"
import { Icon } from "../../components/AppUI"
import { IdentityCard } from "../../components/shared/IdentityCard"
import { EmploymentCard } from "../../components/shared/EmploymentCard"
import { PaymentList } from "../../components/shared/PaymentList"
import { SectionHead } from "../../components/AppUI"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { sitePhoto } from "../../data/mockData"

export default function Overview() {
  const navigate = useNavigate()
  const { language, setModal, emergencyContact, notify, profile } = useOutletContext<WorkerContextType>()

  const go = (next: string) => {
    navigate(`/${next.replace(/\s+/g, '-').toLowerCase()}`)
  }

  const download = () => {
    const blob = new Blob(
      [
        "PEHCHAAN — DIGITAL WORKER ID\nRamesh Kumar\nID: PH-2025-084729\nMason · Pune, Maharashtra\nVerified worker\n\nYour identity. Your work. Your future.",
      ],
      { type: "text/plain" },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "Pehchaan-Ramesh-Kumar.txt"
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
            {language === "English" ? `Namaste, ${profile?.name?.split(' ')[0] || 'Ramesh'}` : `नमस्ते, ${profile?.name?.split(' ')[0] || 'रमेश'}`}{" "}
            <span className="greeting-dot" />
          </h1>
          <p>Here's a look at your work, your progress, and what's next.</p>
        </div>
        <div className="date-label">
          <Icon name="calendar" size={16} />
          <span>Wednesday, 25 June 2025</span>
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
            label: "Days worked this month",
            value: "24",
            note: "of 26 working days",
            tone: "blue",
          },
          {
            icon: "wallet",
            label: "Earnings this month",
            value: "₹19,200",
            note: "₹800 daily wage",
            tone: "green",
          },
          {
            icon: "skill",
            label: "Verified skills",
            value: "03",
            note: "Your experience, recognised",
            tone: "orange",
          },
          {
            icon: "shield",
            label: "Eligible welfare schemes",
            value: "04",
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
              title="Your current employment"
              link="View all"
              onClick={() => go("Employment")}
            />
            <EmploymentCard 
              employment={{
                id: "mock",
                projectName: "Skyline Residency",
                contractorName: "Sharma Constructions Pvt. Ltd.",
                location: "Hinjewadi, Pune",
                role: "Mason",
                wageAmount: 800,
                wageType: "DAY",
                startDate: "2025-06-02",
                endDate: null,
                status: "ACTIVE"
              }}
              onViewDetails={() => setModal("Employment details")} 
            />
          </section>
          <section className="panel payments-panel">
            <SectionHead
              title="Recent payments"
              link="View all payments"
              onClick={() => go("Wages & payments")}
            />
            <PaymentList filter="All payments" isOverview={true} />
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
            <SectionHead title="Your Pehchaan" />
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
