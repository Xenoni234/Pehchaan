import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Icon, SectionHead, Badge } from "../../components/AppUI"
import MapView from "../../components/maps/MapView"
import WorksiteForm from "../../components/shared/WorksiteForm"
import { worksiteService, type WorksiteResponse } from "../../data/services/worksiteService"
import "../../styles/work.css"

export default function ContractorWorksites() {
  const navigate = useNavigate()
  const [worksites, setWorksites] = useState<WorksiteResponse[] | null>(null)
  const [error, setError] = useState("")
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = await worksiteService.getMyWorksites()
      setWorksites(data.worksites)
      setError("")
    } catch (err) {
      setError((err as Error).message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">CONTRACTOR WORKSPACE</span>
          <h1>Worksites</h1>
          <p>Every site you run, with the GPS point workers check in against.</p>
        </div>
        {!creating && (
          <button className="primary-button" onClick={() => setCreating(true)}>
            <Icon name="plus" size={16} /> New worksite
          </button>
        )}
      </div>

      {error && <div className="work-banner error"><Icon name="help" size={18} /><div>{error}</div></div>}

      {creating && (
        <section className="panel" style={{ marginBottom: 22 }}>
          <SectionHead title="New worksite" />
          <div style={{ padding: 22 }}>
            <WorksiteForm
              submitLabel="Create worksite"
              onCancel={() => setCreating(false)}
              onSubmit={async (data) => {
                const site = await worksiteService.createMyWorksite(data)
                setCreating(false)
                navigate(`/contractor/worksites/${site.id}`)
              }}
            />
          </div>
        </section>
      )}

      {worksites && worksites.some((w) => w.latitude != null) && (
        <section className="panel" style={{ marginBottom: 22, padding: 12 }}>
          <MapView
            height={260}
            markers={worksites.map((w) => ({
              key: w.id,
              position: [w.latitude, w.longitude],
              label: w.name,
              kind: w.status === "ACTIVE" ? "primary" : "success",
            }))}
          />
        </section>
      )}

      <section className="panel">
        <SectionHead title={`Your worksites${worksites ? ` (${worksites.length})` : ""}`} />
        {worksites === null && !error && (
          <div className="loading-state"><span className="spinner" /> Loading worksites…</div>
        )}
        {worksites?.length === 0 && (
          <div className="empty-state">
            <Icon name="work" />
            <h3>No worksites yet</h3>
            <p>Create one, or accept a builder's hire request to get a site.</p>
          </div>
        )}
        {worksites?.map((w) => (
          <button key={w.id} className="record-item" style={{ width: "100%", textAlign: "left" }} onClick={() => navigate(`/contractor/worksites/${w.id}`)}>
            <span className="project-icon"><Icon name="work" /></span>
            <div>
              <h3>{w.name}</h3>
              <p>{[w.city, w.state].filter(Boolean).join(", ") || "Location not set"}</p>
              <span className="muted">
                {w.latitude != null ? "GPS check-in enabled" : "No GPS pin — open to add one"}
                {w.dailyWage != null && ` · ₹${Number(w.dailyWage).toLocaleString("en-IN")}/day`}
              </span>
            </div>
            {w.status === "ACTIVE" ? <Badge>{w.status}</Badge> : <Badge neutral>{w.status}</Badge>}
          </button>
        ))}
      </section>
    </>
  )
}
