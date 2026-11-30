import { useCallback, useEffect, useState } from "react"
import { Icon, SectionHead } from "../AppUI"
import { ATTENDANCE_RADIUS_M, getBrowserLocation, webApi, type WorkerDashboard } from "../../data/services/webApi"
import "../../styles/work.css"
import MapView from "../maps/MapView"

/** GPS-verified self check-in for each active site assignment (writes to the shared attendance table). */
export default function SiteCheckIn({ notify, onMarked }: { notify: (m: string) => void; onMarked: () => void }) {
  const [sites, setSites] = useState<WorkerDashboard["sites"] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(() => {
    webApi<WorkerDashboard>("/api/worker")
      .then((d) => setSites(d.sites))
      .catch(() => setSites([]))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const checkIn = async (site: WorkerDashboard["sites"][number]) => {
    setBusy(site.employmentId)
    try {
      const coords = await getBrowserLocation()
      const res = await webApi<{ distanceMeters: number }>("/api/worker/attendance", {
        method: "POST",
        body: { employmentId: site.employmentId, ...coords },
      })
      notify(`Attendance marked at ${site.name} (${res.distanceMeters} m from site).`)
      load()
      onMarked()
    } catch (err) {
      notify((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  if (!sites || sites.length === 0) return null

  return (
    <section className="panel" style={{ marginBottom: 22 }}>
      <SectionHead title="Today's check-in" />
      {sites.map((s) => (
        <div className="checkin-card" key={s.employmentId}>
          <div className="job-top">
            <div>
              <h3>{s.name}</h3>
              <p>{s.roleTitle} · {s.contractorName} · {s.location}</p>
            </div>
            {s.markedToday && <span className="status-chip COMPLETED"><Icon name="check" size={11} /> Marked today</span>}
          </div>
          {s.latitude !== null && (
            <MapView height={170} radius={ATTENDANCE_RADIUS_M} markers={[{ position: [s.latitude, s.longitude], label: s.name }]} />
          )}
          {!s.markedToday &&
            (s.latitude === null ? (
              <p>This site has no GPS location yet — your contractor will mark your attendance.</p>
            ) : (
              <div className="job-actions">
                <button className="primary-button" disabled={busy === s.employmentId} onClick={() => checkIn(s)}>
                  <Icon name="location" size={16} />
                  {busy === s.employmentId ? "Checking your location…" : "Mark attendance (GPS)"}
                </button>
                <span className="muted" style={{ alignSelf: "center", fontSize: 11 }}>
                  You must be within {ATTENDANCE_RADIUS_M} m of the site.
                </span>
              </div>
            ))}
        </div>
      ))}
    </section>
  )
}
