import { useEffect, useState } from "react"
import { Badge, Icon, SectionHead } from "../AppUI"
import { opportunityService, type Applicant } from "../../data/services/opportunityService"
import { contractorWorkforceService } from "../../data/services/contractorWorkforceService"
import { initialsOf } from "./IdentityCard"

/** Workers who applied to this job from their portal "Opportunities" page. */
export default function JobApplicants({ jobId, wage }: { jobId: string; wage?: number | null }) {
  const [applicants, setApplicants] = useState<Applicant[] | null>(null)
  const [error, setError] = useState("")
  const [assigned, setAssigned] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    opportunityService
      .applicants(jobId)
      .then(setApplicants)
      .catch((err) => setError((err as Error).message))
  }, [jobId])

  const assign = async (a: Applicant) => {
    setBusy(a.workerId)
    setError("")
    try {
      await contractorWorkforceService.assignWorker(jobId, {
        workerId: a.workerId,
        startDate: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()),
        ...(wage ? { wage } : {}),
      })
      setAssigned((s) => new Set(s).add(a.workerId))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="panel spaced">
      <SectionHead title={`Applicants${applicants ? ` (${applicants.length})` : ""}`} />
      {error && <p className="form-error" style={{ padding: "12px 22px 0" }}>{error}</p>}
      {applicants === null && !error && <div className="loading-state"><span className="spinner" /></div>}
      {applicants?.length === 0 && (
        <div className="state-message">
          <Icon name="users" />
          No applicants yet. Verified workers see open jobs in their Opportunities page.
        </div>
      )}
      {applicants?.map((a) => (
        <div className="record-item" key={a.applicationId}>
          <span className="avatar-initials" style={{ width: 40, height: 40 }}>{initialsOf(a.workerName)}</span>
          <div>
            <h3>{a.workerName}</h3>
            <p>{[a.pehchaanId, a.category, a.phone].filter(Boolean).join(" · ")}</p>
            <span className="muted">Applied {new Date(a.appliedAt).toLocaleDateString("en-IN")}</span>
          </div>
          {assigned.has(a.workerId) ? (
            <Badge>Assigned</Badge>
          ) : (
            <button className="primary-button" disabled={busy === a.workerId} onClick={() => assign(a)}>
              {busy === a.workerId ? "Assigning…" : "Assign to job"}
            </button>
          )}
        </div>
      ))}
    </section>
  )
}
