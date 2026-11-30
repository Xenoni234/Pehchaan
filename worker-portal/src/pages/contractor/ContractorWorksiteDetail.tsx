import { useCallback, useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Badge, Icon, SectionHead } from "../../components/AppUI"
import MapView from "../../components/maps/MapView"
import WorksiteForm from "../../components/shared/WorksiteForm"
import { worksiteService, type WorksiteResponse } from "../../data/services/worksiteService"
import { jobService, type JobResponse } from "../../data/services/jobService"
import { contractorWorkforceService, type WorkforceResponse } from "../../data/services/contractorWorkforceService"
import { ATTENDANCE_RADIUS_M } from "../../data/services/webApi"
import "../../styles/work.css"

export default function ContractorWorksiteDetail() {
  const { worksiteId } = useParams<{ worksiteId: string }>()
  const navigate = useNavigate()
  const [site, setSite] = useState<WorksiteResponse | null>(null)
  const [jobs, setJobs] = useState<JobResponse[]>([])
  const [crew, setCrew] = useState<WorkforceResponse[]>([])
  const [error, setError] = useState("")
  const [editing, setEditing] = useState(false)

  const load = useCallback(async () => {
    if (!worksiteId) return
    try {
      const [s, j, w] = await Promise.all([
        worksiteService.getMyWorksite(worksiteId),
        jobService.getMyJobs().catch(() => ({ jobs: [] as JobResponse[] })),
        contractorWorkforceService.getWorkforce().catch(() => ({ workforce: [] as WorkforceResponse[] })),
      ])
      setSite(s)
      setJobs(j.jobs.filter((x) => x.worksiteId === worksiteId))
      setCrew(w.workforce.filter((x) => x.worksiteId === worksiteId && x.status === "ACTIVE"))
      setError("")
    } catch (err) {
      setError((err as Error).message)
    }
  }, [worksiteId])

  useEffect(() => {
    load()
  }, [load])

  if (error) {
    return (
      <div className="error-state">
        <p>{error}</p>
        <button className="secondary-button" onClick={() => navigate("/contractor/worksites")}>Back to worksites</button>
      </div>
    )
  }
  if (!site) return <div className="loading-state"><span className="spinner" /> Loading worksite…</div>

  return (
    <>
      <div className="welcome-row">
        <div>
          <button className="text-link" onClick={() => navigate("/contractor/worksites")}>← All worksites</button>
          <h1 style={{ marginTop: 6 }}>{site.name}</h1>
          <p>{[site.city, site.state].filter(Boolean).join(", ") || "Location not set"}</p>
        </div>
        {!editing && (
          <button className="secondary-button" onClick={() => setEditing(true)}>Edit worksite</button>
        )}
      </div>

      {editing ? (
        <section className="panel" style={{ marginBottom: 22 }}>
          <SectionHead title="Edit worksite" />
          <div style={{ padding: 22 }}>
            <WorksiteForm
              initial={site}
              submitLabel="Save changes"
              onCancel={() => setEditing(false)}
              onSubmit={async (data) => {
                setSite(await worksiteService.updateMyWorksite(site.id, data))
                setEditing(false)
              }}
            />
          </div>
        </section>
      ) : (
        <div className="dashboard-columns">
          <div className="main-column">
            <section className="panel" style={{ padding: 12 }}>
              <MapView
                height={300}
                radius={ATTENDANCE_RADIUS_M}
                markers={[{ position: [site.latitude, site.longitude], label: site.name }]}
              />
              <p className="form-hint" style={{ padding: "8px 6px 0" }}>
                {site.latitude != null
                  ? `Workers can mark GPS attendance within ${ATTENDANCE_RADIUS_M} m of this pin.`
                  : "Add a GPS pin (Edit worksite) so workers can check in from their phones."}
              </p>
            </section>
            <section className="panel spaced">
              <SectionHead title={`On site (${crew.length})`} link="Workforce" onClick={() => navigate("/contractor/workforce")} />
              {crew.length === 0 && <p style={{ padding: 22 }}>No workers assigned here yet.</p>}
              {crew.map((w) => (
                <div className="record-item" key={w.employmentId}>
                  <span className="avatar-initials" style={{ width: 40, height: 40 }}>
                    {w.workerName.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                  </span>
                  <div>
                    <h3>{w.workerName}</h3>
                    <p>{w.jobTitle || "Assigned"} · since {new Date(w.startDate).toLocaleDateString("en-IN")}</p>
                  </div>
                  <button className="text-link" onClick={() => navigate(`/contractor/workforce/${w.employmentId}`)}>Details</button>
                </div>
              ))}
            </section>
          </div>
          <div className="side-column">
            <section className="panel">
              <SectionHead title="Site details" />
              <div className="info-list">
                <div><span>Status</span><strong>{site.status === "ACTIVE" ? <Badge>ACTIVE</Badge> : <Badge neutral>{site.status}</Badge>}</strong></div>
                <div><span>Daily wage</span><strong>{site.dailyWage != null ? `₹${Number(site.dailyWage).toLocaleString("en-IN")}` : "—"}</strong></div>
                <div><span>GPS check-in</span><strong>{site.latitude != null ? "Enabled" : "Not set"}</strong></div>
              </div>
            </section>
            <section className="panel spaced">
              <SectionHead title={`Jobs (${jobs.length})`} link="New job" onClick={() => navigate("/contractor/jobs")} />
              {jobs.length === 0 && <p style={{ padding: 22 }}>No jobs posted for this site.</p>}
              {jobs.map((j) => (
                <button key={j.id} className="record-item" style={{ width: "100%", textAlign: "left" }} onClick={() => navigate(`/contractor/jobs/${j.id}`)}>
                  <span className="project-icon"><Icon name="work" /></span>
                  <div>
                    <h3>{j.title}</h3>
                    <p>{j.wageAmount ? `₹${j.wageAmount} / ${(j.wageType || "day").toLowerCase()}` : "Wage not set"}</p>
                  </div>
                  <Badge neutral>{j.status}</Badge>
                </button>
              ))}
            </section>
          </div>
        </div>
      )}
    </>
  )
}
