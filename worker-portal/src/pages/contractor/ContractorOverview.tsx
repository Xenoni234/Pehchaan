import { useOutletContext } from "react-router-dom"
import { Icon } from "../../components/AppUI"
import { ContractorContextType } from "../../layouts/ContractorLayout"

export default function ContractorOverview() {
  const { profile } = useOutletContext<ContractorContextType>()

  return (
    <div className="fade-in">
      <header className="page-header">
        <h1>Welcome, {profile?.companyName || "Contractor"}</h1>
        <p className="muted">Manage your profile.</p>
      </header>

      <section className="dashboard-grid" style={{ marginTop: '24px' }}>
        <div className="stat-card">
          <Icon name="identity" size={24} />
          <div>
            <span className="stat-value">{profile?.companyName || "Company Name"}</span>
            <span className="stat-label">Contractor Profile</span>
          </div>
        </div>
      </section>

      <section style={{ marginTop: '32px' }}>
        <h2>Quick Actions</h2>
        <div className="feature-grid" style={{ marginTop: '16px' }}>
          <div className="feature-card">
            <Icon name="identity" size={24} />
            <h3>Update Profile</h3>
            <p className="muted">Keep your company details up to date.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
