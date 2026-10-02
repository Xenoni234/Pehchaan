import { useEffect, useState } from "react"
import { useOutletContext } from "react-router-dom"
import { Icon, SectionHead, Badge } from "../../components/AppUI"
import { EmploymentCard } from "../../components/shared/EmploymentCard"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { EmploymentDto, EmploymentService } from "../../data/services/employmentService"

const monthYearFormatter = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })

export default function Employment() {
  const { setModal } = useOutletContext<WorkerContextType>()
  const [employments, setEmployments] = useState<EmploymentDto[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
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
    return <div style={{ padding: '2rem' }}>Loading employment data...</div>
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
                onViewDetails={() => setModal("Employment details")} 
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
