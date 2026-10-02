import { Badge, Icon } from "../AppUI"
import { EmploymentDto } from "../../data/services/employmentService"

const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

export function EmploymentCard({ 
  employment, 
  onViewDetails 
}: { 
  employment: EmploymentDto
  onViewDetails: () => void 
}) {
  return (
    <div className="employment-content">
      <div className="project-icon">
        <Icon name="work" size={25} />
      </div>
      <div className="project-description">
        <h3>{employment.projectName}</h3>
        <p>{employment.contractorName}</p>
        <span>
          <Icon name="location" size={14} /> {employment.location}
        </span>
      </div>
      <Badge>{employment.status}</Badge>
      <div className="employment-meta">
        <div>
          <span>YOUR ROLE</span>
          <strong>{employment.role}</strong>
        </div>
        <div>
          <span>WAGE</span>
          <strong>
            {employment.wageAmount ? `₹${employment.wageAmount}` : 'N/A'} {employment.wageType ? <small>{`/ ${employment.wageType.toLowerCase()}`}</small> : ''}
          </strong>
        </div>
        <div>
          <span>STARTED ON</span>
          <strong>{dateFormatter.format(new Date(employment.startDate))}</strong>
        </div>
      </div>
      <div className="employment-foot">
        <span>
          <span className="status-dot" /> Attendance marked for today
        </span>
        <button
          className="text-link"
          onClick={onViewDetails}
        >
          View details
          <Icon name="arrow" size={16} />
        </button>
      </div>
    </div>
  )
}
