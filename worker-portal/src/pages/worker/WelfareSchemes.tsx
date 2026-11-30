import { useOutletContext } from "react-router-dom"
import { useState, useEffect } from "react"
import { Icon, Badge } from "../../components/AppUI"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { schemeService, WorkerSchemeResponse } from "../../data/services/schemeService"

export default function WelfareSchemes() {
  const { showScheme } = useOutletContext<WorkerContextType>()
  
  const [schemes, setSchemes] = useState<WorkerSchemeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [applyingSchemeId, setApplyingSchemeId] = useState<string | null>(null)

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    async function fetchSchemes() {
      try {
        setLoading(true)
        setError(null)
        const response = await schemeService.getMySchemes()
        setSchemes(response.schemes)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load schemes")
      } finally {
        setLoading(false)
      }
    }
    fetchSchemes()
  }, [reloadKey])

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
      case "COMPLETED":
        return <Badge>Approved</Badge>
      case "REJECTED":
        return <Badge destructive>Rejected</Badge>
      case "ACTION_REQUIRED":
        return <Badge warning>Action required</Badge>
      case "UNDER_REVIEW":
        return <Badge neutral>Under review</Badge>
      case "SUBMITTED":
        return <Badge neutral>Submitted</Badge>
      case "DRAFT":
      default:
        return <Badge neutral>Potentially eligible</Badge>
    }
  }

  const handleApply = async (schemeId: string) => {
    try {
      setApplyingSchemeId(schemeId)
      setError(null)
      const updatedScheme = await schemeService.applyForScheme(schemeId)
      setSchemes((prev) => 
        prev.map(s => s.schemeId === schemeId ? updatedScheme : s)
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to apply for scheme")
    } finally {
      setApplyingSchemeId(null)
    }
  }

  const canApply = (status: string) => {
    return status === "DRAFT" || status === "REJECTED"
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MY WORKER WORKSPACE</span>
          <h1>Welfare schemes</h1>
          <p>Discover support for you and your family.</p>
        </div>
      </div>
      
      {loading ? (
        <div className="loading-state">
          <Icon name="opportunity" size={32} className="spin" />
          <p>Loading your schemes...</p>
        </div>
      ) : error ? (
        <div className="error-state">
          <Icon name="shield" size={32} />
          <p>{error}</p>
          <button className="btn btn-secondary" onClick={() => setReloadKey((k) => k + 1)}>Retry</button>
        </div>
      ) : schemes.length === 0 ? (
        <div className="empty-state">
          <Icon name="opportunity" size={32} />
          <p>No schemes available yet.</p>
        </div>
      ) : (
        <div className="feature-grid">
          {schemes.map((scheme) => (
            <section className="panel feature-card" key={scheme.schemeId}>
              <span className="stat-icon purple">
                <Icon name="shield" size={24} />
              </span>
              {getStatusBadge(scheme.workerStatus)}
              <h2>{scheme.name}</h2>
              <p>{scheme.shortDescription}</p>
              <span className="muted">{scheme.provider}</span>
              <button className="text-link" onClick={() => showScheme(scheme)} aria-label={`Details for ${scheme.name}`}>
                Check eligibility
              </button>
              {canApply(scheme.workerStatus) && (
                <button 
                  className="btn btn-primary" 
                  style={{marginTop: '10px'}}
                  onClick={() => handleApply(scheme.schemeId)}
                  disabled={applyingSchemeId === scheme.schemeId}
                >
                  {applyingSchemeId === scheme.schemeId ? "Applying..." : "Apply"}
                </button>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  )
}
