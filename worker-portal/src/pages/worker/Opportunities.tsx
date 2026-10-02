import { useOutletContext } from "react-router-dom"
import { Icon, Badge } from "../../components/AppUI"
import { WorkerContextType } from "../../layouts/WorkerLayout"

export default function Opportunities() {
  const { setModal } = useOutletContext<WorkerContextType>()

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MY WORKER WORKSPACE</span>
          <h1>Opportunities</h1>
          <p>Ways to grow your skills and find new work.</p>
        </div>
      </div>
      <div className="feature-grid">
        <section className="panel feature-card highlighted">
          <span className="stat-icon purple">
            <Icon name="opportunity" size={24} />
          </span>
          <Badge>Matched to your skills</Badge>
          <h2>Advanced masonry training</h2>
          <p>
            Learn modern finishing techniques. Organised by the Pune Skill
            Development Centre.
          </p>
          <span className="muted">05 – 07 July 2025 · 3 days</span>
          <button
            className="text-link"
            onClick={() => setModal("Advanced masonry training")}
          >
            Learn more
            <Icon name="arrow" size={16} />
          </button>
        </section>
        <section className="panel feature-card">
          <span className="stat-icon blue">
            <Icon name="work" size={24} />
          </span>
          <Badge neutral>Upcoming work</Badge>
          <h2>Senior Mason</h2>
          <p>
            Site supervisor role at a new commercial complex in Baner, Pune.
          </p>
          <span className="muted">Starts August 2025 · 6 months duration</span>
          <button
            className="text-link"
            onClick={() => setModal("Senior Mason role")}
          >
            View requirements
            <Icon name="arrow" size={16} />
          </button>
        </section>
      </div>
    </>
  )
}
