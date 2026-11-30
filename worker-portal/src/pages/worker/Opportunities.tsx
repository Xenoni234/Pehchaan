import { useCallback, useEffect, useState } from "react"
import { Link, useOutletContext } from "react-router-dom"
import { Badge, Icon, SectionHead } from "../../components/AppUI"
import MapView from "../../components/maps/MapView"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { opportunityService, type Opportunity } from "../../data/services/opportunityService"
import "../../styles/work.css"

const wage = (o: Opportunity) =>
  o.wageAmount ? `₹${Number(o.wageAmount).toLocaleString("en-IN")} / ${(o.wageType || "day").toLowerCase()}` : "Wage on discussion"

export default function Opportunities() {
  const { notify, profile } = useOutletContext<WorkerContextType>()
  const [jobs, setJobs] = useState<Opportunity[] | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setJobs(await opportunityService.list())
      setError("")
    } catch (err) {
      setError((err as Error).message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const apply = async (job: Opportunity) => {
    setBusy(job.jobId)
    try {
      await opportunityService.apply(job.jobId)
      notify(`Applied to ${job.title}. ${job.contractorName} has been notified.`)
      load()
    } catch (err) {
      notify((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const verified = profile?.verificationStatus === "VERIFIED"

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">GROW & THRIVE</span>
          <h1>Opportunities</h1>
          <p>Open site jobs from contractors on Pehchaan, and daily work from customers.</p>
        </div>
      </div>

      {!verified && profile && (
        <div className="work-banner warning">
          <Icon name="shield" size={18} />
          <div><strong>Verification in progress</strong>You can apply to jobs once your Pehchaan ID is issued.</div>
        </div>
      )}
      {error && <div className="work-banner error"><Icon name="help" size={18} /><div>{error}</div></div>}

      <section className="opportunity-strip" style={{ marginBottom: 22 }}>
        <span className="opportunity-icon"><Icon name="bell" size={25} /></span>
        <div>
          <h3>Daily jobs from customers near you</h3>
          <p>Go online to receive same-day requests for your trade — paid directly after each job.</p>
        </div>
        <Link className="text-link" to="/job-requests">
          Open job requests <Icon name="arrow" size={17} />
        </Link>
      </section>

      {jobs && jobs.some((j) => j.latitude != null) && (
        <section className="panel" style={{ padding: 12, marginBottom: 22 }}>
          <MapView
            height={240}
            markers={jobs.map((j) => ({ key: j.jobId, position: [j.latitude, j.longitude], label: `${j.title} · ${j.contractorName}` }))}
          />
        </section>
      )}

      <section className="panel">
        <SectionHead title={`Open site jobs${jobs ? ` (${jobs.length})` : ""}`} />
        {jobs === null && !error && <div className="loading-state"><span className="spinner" /> Finding open jobs…</div>}
        {jobs?.length === 0 && (
          <div className="empty-state">
            <Icon name="opportunity" />
            <h3>No open site jobs right now</h3>
            <p>New jobs from contractors will appear here. Meanwhile, go online for daily jobs.</p>
          </div>
        )}
        {jobs?.map((j) => (
          <div className="job-card" key={j.jobId}>
            <div className="job-top">
              <div>
                {j.applied ? <Badge>Applied</Badge> : <Badge neutral>{j.employmentType ? j.employmentType.toLowerCase() : "Open"}</Badge>}
                <h3 style={{ marginTop: 8 }}>{j.title}</h3>
                <p>{j.contractorName}{j.worksiteName ? ` · ${j.worksiteName}` : ""}</p>
              </div>
              <span className="job-rate">{wage(j)}</span>
            </div>
            <div className="job-meta">
              {j.location && <span><Icon name="location" size={14} /> {j.location}</span>}
              {j.startDate && <span><Icon name="calendar" size={14} /> Starts {new Date(j.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>}
            </div>
            {j.description && <p>{j.description}</p>}
            <div className="job-actions">
              <button className="primary-button" disabled={j.applied || !verified || busy === j.jobId} onClick={() => apply(j)}>
                {j.applied ? "Applied" : busy === j.jobId ? "Applying…" : "Apply"}
              </button>
              {j.latitude != null && (
                <a
                  className="secondary-button"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${j.latitude},${j.longitude}`}
                >
                  <Icon name="location" size={16} /> Directions
                </a>
              )}
            </div>
          </div>
        ))}
      </section>
    </>
  )
}
