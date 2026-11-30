import { useEffect, useState } from "react"
import { useNavigate, useOutletContext } from "react-router-dom"
import { Badge, Icon, SectionHead } from "../../components/AppUI"
import { ContractorContextType } from "../../layouts/ContractorLayout"
import { worksiteService, type WorksiteResponse } from "../../data/services/worksiteService"
import { contractorWorkforceService, type WorkforceResponse } from "../../data/services/contractorWorkforceService"
import { contractorAttendanceService, type ContractorAttendanceResponse } from "../../data/services/contractorAttendanceService"
import { contractorWageService, type ContractorWageResponse } from "../../data/services/contractorWageService"

const todayIso = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())
const rupees = (n: number) => `₹${Number(n).toLocaleString("en-IN")}`

export default function ContractorOverview() {
  const { profile } = useOutletContext<ContractorContextType>()
  const navigate = useNavigate()
  const [worksites, setWorksites] = useState<WorksiteResponse[] | null>(null)
  const [workforce, setWorkforce] = useState<WorkforceResponse[] | null>(null)
  const [todayAttendance, setTodayAttendance] = useState<ContractorAttendanceResponse[] | null>(null)
  const [wages, setWages] = useState<ContractorWageResponse[] | null>(null)

  useEffect(() => {
    // Each panel loads independently so one failing API doesn't blank the page.
    worksiteService.getMyWorksites().then((r) => setWorksites(r.worksites)).catch(() => setWorksites([]))
    contractorWorkforceService.getWorkforce().then((r) => setWorkforce(r.workforce)).catch(() => setWorkforce([]))
    contractorAttendanceService.getAttendance(undefined, todayIso()).then(setTodayAttendance).catch(() => setTodayAttendance([]))
    contractorWageService.getWages().then(setWages).catch(() => setWages([]))
  }, [])

  const activeSites = worksites?.filter((w) => w.status === "ACTIVE") ?? []
  const activeWorkers = workforce?.filter((w) => w.status === "ACTIVE") ?? []
  const presentToday = todayAttendance?.filter((a) => a.status === "PRESENT").length ?? 0
  const pendingWages = wages?.filter((w) => w.paymentStatus === "PENDING") ?? []
  const pendingTotal = pendingWages.reduce((s, w) => s + Number(w.netAmount), 0)
  const show = (v: number, loaded: unknown) => (loaded === null ? "—" : String(v).padStart(2, "0"))

  const stats = [
    { icon: "work", label: "Active worksites", value: show(activeSites.length, worksites), note: `${worksites?.length ?? 0} in total`, tone: "blue", to: "/contractor/worksites" },
    { icon: "users", label: "Active workforce", value: show(activeWorkers.length, workforce), note: "Workers on your sites", tone: "green", to: "/contractor/workforce" },
    { icon: "calendar", label: "Present today", value: show(presentToday, todayAttendance), note: `of ${activeWorkers.length} active workers`, tone: "orange", to: "/contractor/attendance" },
    { icon: "wallet", label: "Wages to pay", value: wages === null ? "—" : rupees(pendingTotal), note: `${pendingWages.length} pending request(s)`, tone: "purple", to: "/contractor/wages" },
  ]

  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow">YOUR CONTRACTOR WORKSPACE</div>
          <h1>
            Welcome{profile?.companyName ? `, ${profile.companyName}` : ""} <span className="greeting-dot" />
          </h1>
          <p>Your sites, your workforce and the wages they are owed — in one place.</p>
        </div>
        <div className="date-label">
          <Icon name="calendar" size={16} />
          <span>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
        </div>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <button className="stat-card" key={stat.label} onClick={() => navigate(stat.to)}>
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
            <SectionHead title="Wage requests to settle" link="All wages" onClick={() => navigate("/contractor/wages")} />
            {wages === null ? (
              <p style={{ padding: "20px" }}>Loading…</p>
            ) : pendingWages.length === 0 ? (
              <div className="empty-state">
                <Icon name="check" />
                <h3>You're all caught up</h3>
                <p>No pending wage payments.</p>
              </div>
            ) : (
              <div className="payment-list">
                {pendingWages.slice(0, 5).map((w) => (
                  <button className="payment-row" key={w.id} onClick={() => navigate(`/contractor/wages/${w.id}`)} style={{ width: "100%", textAlign: "left" }}>
                    <span className="payment-icon">
                      <Icon name="wallet" size={18} />
                    </span>
                    <div>
                      <strong>{w.workerName}</strong>
                      <span>
                        {w.worksiteName} · {w.daysWorked ?? "—"} day(s)
                      </span>
                    </div>
                    <div className="payment-amount">
                      <strong>{rupees(w.netAmount)}</strong>
                      <span className="pending">
                        <Icon name="calendar" size={11} /> PENDING
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="panel">
            <SectionHead title="Your worksites" link="Manage" onClick={() => navigate("/contractor/worksites")} />
            {worksites === null ? (
              <p style={{ padding: "20px" }}>Loading…</p>
            ) : worksites.length === 0 ? (
              <div className="empty-state">
                <Icon name="work" />
                <h3>No worksites yet</h3>
                <p>Create a worksite, or accept a builder's hire request.</p>
              </div>
            ) : (
              worksites.map((site) => {
                const crew = activeWorkers.filter((w) => w.worksiteId === site.id).length
                return (
                  <div className="record-item" key={site.id}>
                    <span className="project-icon">
                      <Icon name="work" />
                    </span>
                    <div>
                      <h3>{site.name}</h3>
                      <p>{[site.city, site.state].filter(Boolean).join(", ") || "Location not set"}</p>
                      <span className="muted">{crew} active worker(s)</span>
                    </div>
                    {site.status === "ACTIVE" ? <Badge>{site.status}</Badge> : <Badge neutral>{site.status}</Badge>}
                  </div>
                )
              })
            )}
          </section>
        </div>

        <div className="side-column">
          <section className="opportunity-strip" style={{ flexDirection: "column", alignItems: "flex-start" }}>
            <span className="opportunity-icon">
              <Icon name="opportunity" size={25} />
            </span>
            <div>
              <h3>Hire requests from builders</h3>
              <p>Builders send you requests to run their sites. Accepted sites appear in Worksites.</p>
            </div>
            <button className="text-link" onClick={() => navigate("/contractor/hire-requests")}>
              View requests
              <Icon name="arrow" size={17} />
            </button>
          </section>

          <section className="panel" style={{ marginTop: "20px" }}>
            <SectionHead title="Quick actions" />
            <div className="info-list">
              {[
                ["Create a job", "/contractor/jobs"],
                ["Assign a worker", "/contractor/workforce"],
                ["Record attendance", "/contractor/attendance"],
                ["Company profile", "/contractor/profile"],
              ].map(([label, to]) => (
                <div key={to}>
                  <span>{label}</span>
                  <button className="text-link" onClick={() => navigate(to)}>
                    Open <Icon name="arrow" size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
