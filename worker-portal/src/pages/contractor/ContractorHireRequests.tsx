import { useCallback, useEffect, useState } from "react"
import { useNavigate, useOutletContext } from "react-router-dom"
import { Icon, SectionHead } from "../../components/AppUI"
import { ContractorContextType } from "../../layouts/ContractorLayout"
import { webApi, type ContractRequest } from "../../data/services/webApi"
import "../../styles/work.css"

const STATUS_LABEL: Record<ContractRequest["status"], string> = {
  PENDING: "Awaiting reply",
  ACCEPTED: "Accepted",
  REJECTED: "Declined",
  COMPLETED: "Completed",
}

export default function ContractorHireRequests() {
  const { notify } = useOutletContext<ContractorContextType>()
  const navigate = useNavigate()
  const [contracts, setContracts] = useState<ContractRequest[] | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const data = await webApi<{ contracts: ContractRequest[] }>("/api/contractor")
      setContracts(data.contracts)
      setError("")
    } catch (err) {
      setError((err as Error).message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const respond = async (contract: ContractRequest, action: "ACCEPT" | "REJECT") => {
    setBusy(contract.id)
    try {
      await webApi(`/api/contractor/contracts/${contract.id}`, { method: "PATCH", body: { action } })
      notify(
        action === "ACCEPT"
          ? `${contract.siteName} is now one of your worksites. Add jobs and workers to it.`
          : "Request declined.",
      )
    } catch (err) {
      notify((err as Error).message)
    } finally {
      setBusy(null)
      load()
    }
  }

  const pending = contracts?.filter((c) => c.status === "PENDING") ?? []
  const history = contracts?.filter((c) => c.status !== "PENDING") ?? []

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">CONTRACTOR WORKSPACE</span>
          <h1>Hire requests</h1>
          <p>Builders on Pehchaan send you requests to run their sites.</p>
        </div>
      </div>

      {error && (
        <div className="work-banner error">
          <Icon name="help" size={18} />
          <div>{error}</div>
        </div>
      )}

      <section className="panel">
        <SectionHead title={`New requests${pending.length ? ` (${pending.length})` : ""}`} />
        {contracts === null && !error && <p style={{ padding: 22 }}>Loading…</p>}
        {contracts && pending.length === 0 && (
          <div className="empty-state">
            <Icon name="check" />
            <h3>No new requests</h3>
            <p>When a builder wants to hire you, the request will appear here.</p>
          </div>
        )}
        {pending.map((c) => (
          <div className="job-card new" key={c.id}>
            <div className="job-top">
              <div>
                <span className={`status-chip ${c.status}`}>{STATUS_LABEL[c.status]}</span>
                <h3 style={{ marginTop: 8 }}>{c.siteName}</h3>
                <p>From {c.builderName} · {new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
              </div>
            </div>
            <div className="job-meta">
              <span><Icon name="location" size={14} /> {c.siteLocation || "Location not set"}</span>
            </div>
            {c.message && <p style={{ fontStyle: "italic" }}>“{c.message}”</p>}
            <div className="job-actions">
              <button className="primary-button" disabled={busy === c.id} onClick={() => respond(c, "ACCEPT")}>
                <Icon name="check" size={16} /> Accept
              </button>
              <button className="secondary-button" disabled={busy === c.id} onClick={() => respond(c, "REJECT")}>
                Decline
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="panel spaced">
        <SectionHead title="Past requests" link="Go to worksites" onClick={() => navigate("/contractor/worksites")} />
        {contracts && history.length === 0 && <p style={{ padding: 22 }}>No past requests.</p>}
        {history.map((c) => (
          <div className="record-item" key={c.id}>
            <span className="project-icon">
              <Icon name="work" />
            </span>
            <div>
              <h3>{c.siteName}</h3>
              <p>{c.builderName} · {c.siteLocation}</p>
            </div>
            <span className={`status-chip ${c.status}`}>{STATUS_LABEL[c.status]}</span>
          </div>
        ))}
      </section>
    </>
  )
}
