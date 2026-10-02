import { useState } from "react"
import { useOutletContext } from "react-router-dom"
import { Icon } from "../../components/AppUI"
import { ContractorContextType } from "../../layouts/ContractorLayout"
import { contractorService } from "../../data/services/contractorService"

export default function ContractorProfile() {
  const { profile, setProfile, notify } = useOutletContext<ContractorContextType>()
  const [isEditing, setIsEditing] = useState(false)
  const [companyName, setCompanyName] = useState(profile?.companyName || "")
  const [loading, setLoading] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const updated = await contractorService.updateMyProfile({ companyName })
      setProfile(updated)
      setIsEditing(false)
      notify("Company profile updated successfully.")
    } catch (err) {
      console.error(err)
      notify("Failed to update profile.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fade-in">
      <header className="page-header">
        <h1>Company Profile</h1>
        <p className="muted">Manage your contractor identity and details.</p>
      </header>

      <section className="card" style={{ marginTop: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Icon name="identity" /> Profile Details
          </h2>
          {!isEditing && (
            <button className="primary-button" onClick={() => {
              setCompanyName(profile?.companyName || "")
              setIsEditing(true)
            }}>
              Edit Profile
            </button>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label className="field-label" htmlFor="companyName">Company Name</label>
              <input 
                id="companyName" 
                value={companyName} 
                onChange={e => setCompanyName(e.target.value)}
                placeholder="Enter company name"
                required
              />
            </div>
            
            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button 
                type="button" 
                className="secondary-button" 
                onClick={() => setIsEditing(false)}
                disabled={loading}
              >
                Cancel
              </button>
              <button type="submit" className="primary-button" disabled={loading}>
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (
          <div className="info-list">
            <div>
              <span>Company Name</span>
              <strong>{profile?.companyName || "Not provided"}</strong>
            </div>
            <div>
              <span>Contractor ID</span>
              <strong>{profile?.id || "N/A"}</strong>
            </div>
            <div>
              <span>Member Since</span>
              <strong>{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "N/A"}</strong>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
