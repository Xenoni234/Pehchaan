import { useEffect, useState } from "react"
import { useOutletContext } from "react-router-dom"
import { Icon, SectionHead, Badge } from "../../components/AppUI"
import { EmploymentCard } from "../../components/shared/EmploymentCard"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { EmploymentDto, EmploymentService } from "../../data/services/employmentService"
import { AttendanceService } from "../../data/services/attendanceService"

const monthYearFormatter = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })

export default function Employment() {
  const { showEmployment } = useOutletContext<WorkerContextType>()
  const [employments, setEmployments] = useState<EmploymentDto[]>([])
  const [loading, setLoading] = useState(true)
  const [markedSites, setMarkedSites] = useState<Set<string> | null>(null)

  useEffect(() => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())
    AttendanceService.getMyAttendance()
      .then((r) => setMarkedSites(new Set(r.attendance.filter((a) => a.attendanceDate === today).map((a) => a.worksiteName ?? ""))))
      .catch(() => setMarkedSites(null))
    EmploymentService.getMyEmployments()
      .then(res => {
        setEmployments(res.employments)
        setLoading(false)
      })
      .catch(err => {
        console.error("Failed to fetch employments:", err)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return <div className="loading-state"><span className="spinner" /> Loading employment…</div>
  }

  const activeEmployments = employments.filter(e => e.status.toUpperCase() === 'ACTIVE')
  const pastEmployments = employments.filter(e => e.status.toUpperCase() !== 'ACTIVE')

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MY WORKER WORKSPACE</span>
          <h1>Employment</h1>
          <p>A trusted record of every place you have worked.</p>
        </div>
      </div>
      
      {activeEmployments.length > 0 && (
        <section className="panel">
          <SectionHead title="Current employment" />
          {activeEmployments.map(emp => (
            <div key={emp.id} style={{ marginBottom: '1rem' }}>
              <EmploymentCard 
                employment={emp}
                onViewDetails={() => showEmployment(emp)}
                markedToday={markedSites ? markedSites.has(emp.projectName) : undefined}
              />
            </div>
          ))}
        </section>
      )}

      {pastEmployments.length > 0 && (
        <section className="panel spaced">
          <SectionHead title="Employment history" />
          {pastEmployments.map(emp => (
            <div className="record-item" key={emp.id}>
              <span className="project-icon">
                <Icon name="work" />
              </span>
              <div>
                <h3>{emp.projectName}</h3>
                <p>{emp.contractorName} · {emp.location}</p>
                <span className="muted">
                  {monthYearFormatter.format(new Date(emp.startDate))} – {emp.endDate ? monthYearFormatter.format(new Date(emp.endDate)) : 'Present'} · {emp.role}
                </span>
              </div>
              <Badge neutral>{emp.status}</Badge>
            </div>
          ))}
        </section>
      )}

      {employments.length === 0 && (
        <section className="panel spaced">
          <p className="muted">No employment records found.</p>
        </section>
      )}
    </>
  )
}
