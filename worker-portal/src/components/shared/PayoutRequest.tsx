import { useCallback, useEffect, useState } from "react"
import { Icon } from "../AppUI"
import { webApi, type WorkerDashboard } from "../../data/services/webApi"
import "../../styles/work.css"

/** Lets a worker bill their contractor for attendance days that haven't been paid or requested yet. */
export default function PayoutRequest({ notify, onRequested }: { notify: (m: string) => void; onRequested: () => void }) {
  const [summary, setSummary] = useState<WorkerDashboard["siteEarnings"] | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    webApi<WorkerDashboard>("/api/worker")
      .then((d) => setSummary(d.siteEarnings))
      .catch(() => setSummary(null))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const request = async () => {
    setBusy(true)
    try {
      const res = await webApi<{ total: number }>("/api/worker/payouts", { method: "POST" })
      notify(`Payment of ₹${res.total.toLocaleString("en-IN")} requested. Your contractor has been notified.`)
      load()
      onRequested()
    } catch (err) {
      notify((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (!summary || summary.unpaidDays === 0) return null

  return (
    <div className="work-banner info" style={{ alignItems: "center" }}>
      <Icon name="wallet" size={20} />
      <div style={{ flex: 1 }}>
        <strong>₹{summary.unpaidWages.toLocaleString("en-IN")} not yet requested</strong>
        {summary.unpaidDays} day(s) of site work are waiting to be billed to your contractor.
      </div>
      <button className="primary-button" disabled={busy} onClick={request}>
        {busy ? "Requesting…" : "Request payment"}
      </button>
    </div>
  )
}
