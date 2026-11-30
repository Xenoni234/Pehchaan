import { useCallback, useEffect, useState } from "react"
import { useOutletContext } from "react-router-dom"
import { Icon, SectionHead } from "../../components/AppUI"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { getBrowserLocation, webApi, type Booking, type WorkerDashboard } from "../../data/services/webApi"
import MapView from "../../components/maps/MapView"
import "../../styles/work.css"

const rupees = (n: number) => `₹${Number(n).toLocaleString("en-IN")}`
const when = (d: string) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })

const NEXT_STEP: Partial<Record<Booking["status"], { action: string; label: string }>> = {
  ACCEPTED: { action: "START", label: "Start job" },
  IN_PROGRESS: { action: "COMPLETE", label: "Mark job completed" },
}
const STEPS: Booking["status"][] = ["REQUESTED", "ACCEPTED", "IN_PROGRESS", "COMPLETED"]
const STATUS_LABEL: Record<Booking["status"], string> = {
  REQUESTED: "New request",
  ACCEPTED: "Accepted",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
}

export default function JobRequests() {
  const { notify, t } = useOutletContext<WorkerContextType>()
  const [tab, setTab] = useState<"active" | "history">("active")
  const [dash, setDash] = useState<WorkerDashboard | null>(null)
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [d, b] = await Promise.all([
        webApi<WorkerDashboard>("/api/worker"),
        webApi<Booking[]>(`/api/bookings?scope=${tab}`),
      ])
      setDash(d)
      setBookings(b)
      setError("")
    } catch (err) {
      setError((err as Error).message)
    }
  }, [tab])

  useEffect(() => {
    load()
    // New requests arrive from customers; refresh while the page is open and visible.
    const id = window.setInterval(() => document.visibilityState === "visible" && load(), 6000)
    return () => window.clearInterval(id)
  }, [load])

  // While online, share position every minute so customers see live distance and tracking.
  const [sharing, setSharing] = useState<"off" | "on" | "denied">("off")
  const online = !!dash?.worker.isOnline
  useEffect(() => {
    if (!online) {
      setSharing("off")
      return
    }
    let stopped = false
    const share = async () => {
      try {
        const c = await getBrowserLocation()
        if (stopped) return
        await webApi("/api/worker/location", { method: "PATCH", body: c })
        setSharing("on")
      } catch {
        if (!stopped) setSharing("denied")
      }
    }
    share()
    const id = window.setInterval(share, 60000)
    return () => {
      stopped = true
      window.clearInterval(id)
    }
  }, [online])

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key)
    try {
      await fn()
    } catch (err) {
      notify((err as Error).message)
    } finally {
      setBusy(null)
      load()
    }
  }

  const toggleOnline = () =>
    run("online", async () => {
      const res = await webApi<{ isOnline: boolean }>("/api/worker/status", {
        method: "PATCH",
        body: { isOnline: !dash?.worker.isOnline },
      })
      notify(res.isOnline ? "You are online. Nearby customers can book you." : "You are offline.")
    })

  const act = (booking: Booking, action: string) =>
    run(booking.id, async () => {
      await webApi(`/api/bookings/${booking.id}`, { method: "PATCH", body: { action } })
      const messages: Record<string, string> = {
        ACCEPT: `Job accepted. ${booking.customer.name} has been notified.`,
        DECLINE: "Request declined.",
        START: "Job started. All the best!",
        COMPLETE: `Job completed. ${rupees(booking.rate)} added to your earnings.`,
      }
      notify(messages[action])
    })

  const worker = dash?.worker
  const verified = worker?.verificationStatus === "VERIFIED"
  const requests = bookings?.filter((b) => b.status === "REQUESTED") ?? []
  const ongoing = bookings?.filter((b) => b.status === "ACCEPTED" || b.status === "IN_PROGRESS") ?? []

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MY WORK</span>
          <h1>{t("Job requests")}</h1>
          <p>{t("Go online to get daily jobs from customers near you.")}</p>
        </div>
      </div>

      {error && (
        <div className="work-banner error">
          <Icon name="help" size={18} />
          <div>{error}</div>
        </div>
      )}
      {worker?.verificationStatus === "PENDING" && (
        <div className="work-banner warning">
          <Icon name="shield" size={18} />
          <div>
            <strong>Verification in progress</strong>
            You can go online and take jobs once your Pehchaan ID is issued.
          </div>
        </div>
      )}
      {worker?.verificationStatus === "REJECTED" && (
        <div className="work-banner error">
          <Icon name="shield" size={18} />
          <div>
            <strong>Verification was not approved</strong>
            {worker.rejectionReason}
          </div>
        </div>
      )}

      <section className="panel">
        <div className="online-card">
          <div>
            <h2>
              <span className={`online-dot ${worker?.isOnline ? "on" : ""}`} />
              {worker?.isOnline ? t("You are online") : t("You are offline")}
            </h2>
            <p>
              {worker?.isOnline
                ? `Customers nearby can see you as a ${worker.category} at ${rupees(worker.dailyRate)}/day.`
                : t("Turn on to start receiving job requests.")}
            </p>
            {online && (
              <p style={{ fontSize: 11, marginTop: 4 }}>
                {sharing === "on" && "📍 Sharing your live location with customers."}
                {sharing === "denied" && "Location is off — allow location access so customers can find you nearby."}
              </p>
            )}
          </div>
          <button
            className={`switch ${worker?.isOnline ? "on" : ""}`}
            role="switch"
            aria-checked={!!worker?.isOnline}
            aria-label="Available for jobs"
            disabled={!verified || busy === "online"}
            onClick={toggleOnline}
          />
        </div>
      </section>

      <div className="stats-grid">
        {[
          { icon: "wallet", tone: "green", label: t("Earned today"), value: dash ? rupees(dash.earnings.bookingToday) : "—", note: "From completed jobs" },
          { icon: "wallet", tone: "blue", label: t("Earned from jobs"), value: dash ? rupees(dash.earnings.bookingTotal) : "—", note: "All time" },
          { icon: "skill", tone: "orange", label: t("Your rating"), value: worker?.ratingCount ? `${worker.ratingAvg.toFixed(1)} ★` : "New", note: worker?.ratingCount ? `${worker.ratingCount} review(s)` : "No reviews yet" },
          { icon: "bell", tone: "purple", label: t("New requests"), value: String(requests.length).padStart(2, "0"), note: "Waiting for your answer" },
        ].map((s) => (
          <div className="stat-card" key={s.label}>
            <span className={`stat-icon ${s.tone}`}>
              <Icon name={s.icon as any} size={19} />
            </span>
            <span className="stat-label">{s.label}</span>
            <strong>{s.value}</strong>
            <span className="stat-note">{s.note}</span>
          </div>
        ))}
      </div>

      <section className="panel">
        <SectionHead title={t("Your jobs")} />
        <div className="work-tabs">
          <button className={tab === "active" ? "selected" : ""} onClick={() => setTab("active")}>
            {t("Requests & ongoing")} {requests.length > 0 && <span className="work-count">{requests.length}</span>}
          </button>
          <button className={tab === "history" ? "selected" : ""} onClick={() => setTab("history")}>
            {t("History")}
          </button>
        </div>

        {bookings === null && !error && <p style={{ padding: 22 }}>Loading…</p>}

        {tab === "active" && bookings && requests.length + ongoing.length === 0 && (
          <div className="empty-state">
            <Icon name="bell" />
            <h3>{worker?.isOnline ? "Waiting for nearby requests" : "No requests right now"}</h3>
            <p>{worker?.isOnline ? "We'll show new job requests here as soon as they arrive." : "Go online to start receiving job requests."}</p>
          </div>
        )}

        {tab === "active" &&
          [...requests, ...ongoing].map((b) => {
            const step = STEPS.indexOf(b.status)
            const next = NEXT_STEP[b.status]
            return (
              <div className={`job-card ${b.status === "REQUESTED" ? "new" : ""}`} key={b.id}>
                <div className="job-top">
                  <div>
                    <span className={`status-chip ${b.status}`}>{STATUS_LABEL[b.status]}</span>
                    <h3 style={{ marginTop: 8 }}>{b.category} work for {b.customer.name}</h3>
                    <p>Requested {when(b.createdAt)}</p>
                  </div>
                  <span className="job-rate">{rupees(b.rate)}</span>
                </div>
                <div className="job-meta">
                  <span><Icon name="location" size={14} /> {b.address}</span>
                  {b.status !== "REQUESTED" && b.customer.phone && (
                    <span><Icon name="phone" size={14} /> +91 {b.customer.phone}</span>
                  )}
                </div>
                {b.status !== "REQUESTED" && b.customer.latitude != null && (
                  <MapView
                    height={180}
                    markers={[
                      { position: [b.customer.latitude, b.customer.longitude], label: `${b.customer.name} — job location`, kind: "ink", pinLabel: "⌂" },
                    ]}
                  />
                )}
                {b.status !== "REQUESTED" && (
                  <div className="steps" aria-label={`Status: ${STATUS_LABEL[b.status]}`}>
                    {STEPS.map((s, i) => (
                      <span key={s} className={i <= step ? "done" : ""}>{STATUS_LABEL[s]}</span>
                    ))}
                  </div>
                )}
                <div className="job-actions">
                  {b.status === "REQUESTED" ? (
                    <>
                      <button className="primary-button" disabled={busy === b.id} onClick={() => act(b, "ACCEPT")}>
                        <Icon name="check" size={16} /> {t("Accept job")}
                      </button>
                      <button className="secondary-button" disabled={busy === b.id} onClick={() => act(b, "DECLINE")}>
                        {t("Decline")}
                      </button>
                    </>
                  ) : (
                    <>
                      {next && (
                        <button className="primary-button" disabled={busy === b.id} onClick={() => act(b, next.action)}>
                          {t(next.label)}
                        </button>
                      )}
                      {b.customer.phone && (
                        <a className="secondary-button" href={`tel:+91${b.customer.phone}`}>
                          <Icon name="phone" size={16} /> {t("Call customer")}
                        </a>
                      )}
                      {b.customer.latitude !== null && (
                        <a
                          className="secondary-button"
                          target="_blank"
                          rel="noopener noreferrer"
                          href={`https://www.google.com/maps/dir/?api=1&destination=${b.customer.latitude},${b.customer.longitude}`}
                        >
                          <Icon name="location" size={16} /> {t("Directions")}
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })}

        {tab === "history" && bookings && bookings.length === 0 && (
          <div className="empty-state">
            <Icon name="work" />
            <h3>No past jobs yet</h3>
            <p>Completed, declined and cancelled jobs will appear here.</p>
          </div>
        )}
        {tab === "history" &&
          bookings?.map((b) => (
            <div className="record-item" key={b.id}>
              <span className="project-icon">
                <Icon name="work" />
              </span>
              <div>
                <h3>{b.category} · {b.customer.name}</h3>
                <p>{b.address}</p>
                <span className="muted">
                  {when(b.completedAt || b.createdAt)} · {rupees(b.rate)}
                  {b.status === "COMPLETED" && (b.paidAt ? ` · Paid by ${b.paymentMethod === "UPI" ? "UPI" : "cash"}` : " · Payment pending")}
                  {b.review && ` · Rated ${"★".repeat(b.review.rating)}`}
                  {b.review?.comment && ` “${b.review.comment}”`}
                </span>
              </div>
              <span className={`status-chip ${b.status}`}>{STATUS_LABEL[b.status]}</span>
            </div>
          ))}
      </section>
    </>
  )
}
