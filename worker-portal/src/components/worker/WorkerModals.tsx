import { useEffect, useState, type FormEvent } from "react"
import { Icon } from "../AppUI"
import { WorkerService, type WorkerProfileDto } from "../../data/services/workerService"
import { skillService, type SkillCatalogItem } from "../../data/services/skillService"
import { notificationService, type NotificationResponse } from "../../data/services/notificationService"
import type { WageRecord } from "../../data/services/wageService"
import type { AttendanceDto } from "../../data/services/attendanceService"
import type { WorkerSchemeResponse } from "../../data/services/schemeService"

const rupees = (n: number | null | undefined) => (n == null ? "—" : `₹${Number(n).toLocaleString("en-IN")}`)
const day = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"
const time = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "—"

export function EmergencyContactForm({
  profile,
  onSaved,
  notify,
}: {
  profile: WorkerProfileDto | null
  onSaved: (p: WorkerProfileDto) => void
  notify: (m: string) => void
}) {
  const [form, setForm] = useState({
    name: profile?.emergencyName ?? "",
    phone: profile?.emergencyPhone ?? "",
    relationship: profile?.emergencyRelationship ?? "Spouse",
  })
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError("")
    try {
      const updated = await WorkerService.updateEmergencyContact({ ...form, relationship: form.relationship || null })
      onSaved(updated)
      notify("Emergency contact saved.")
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <p>Who should we call if something happens at work?</p>
      <form className="form-grid" onSubmit={submit}>
        {error && <p className="form-error">{error}</p>}
        <label>
          Contact name
          <input required maxLength={255} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label>
          Mobile number
          <input required type="tel" placeholder="10-digit mobile" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </label>
        <label>
          Relationship
          <select value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })}>
            {["Spouse", "Parent", "Sibling", "Child", "Friend", "Other"].map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <button className="primary-button full-width" disabled={saving}>
          {saving ? "Saving…" : "Save contact"} <Icon name="check" size={17} />
        </button>
      </form>
    </>
  )
}

export function AddSkillForm({ onAdded, notify }: { onAdded: () => void; notify: (m: string) => void }) {
  const [catalog, setCatalog] = useState<SkillCatalogItem[] | null>(null)
  const [skillId, setSkillId] = useState("")
  const [level, setLevel] = useState("INTERMEDIATE")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    skillService
      .getCatalog()
      .then((list) => {
        setCatalog(list)
        setSkillId(list[0]?.id ?? "")
      })
      .catch((err) => setError((err as Error).message))
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError("")
    try {
      await skillService.addSkill(skillId, level)
      notify("Skill added. It will show as verified once our team checks it.")
      onAdded()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <p>Add a skill to your Pehchaan profile. Our team verifies it, usually with your contractor.</p>
      <form className="form-grid" onSubmit={submit}>
        {error && <p className="form-error">{error}</p>}
        {catalog === null && !error && <p className="muted">Loading skills…</p>}
        {catalog && (
          <>
            <label>
              Skill
              <select required value={skillId} onChange={(e) => setSkillId(e.target.value)}>
                {catalog.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}{s.category ? ` — ${s.category}` : ""}</option>
                ))}
              </select>
            </label>
            <label>
              Your level
              <select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="BEGINNER">Beginner — learning</option>
                <option value="INTERMEDIATE">Intermediate — can work alone</option>
                <option value="ADVANCED">Advanced — 5+ years</option>
                <option value="EXPERT">Expert — can lead a team</option>
              </select>
            </label>
            <button className="primary-button full-width" disabled={saving || !skillId}>
              {saving ? "Adding…" : "Request verification"}
            </button>
          </>
        )}
      </form>
    </>
  )
}

export function NotificationsPanel({
  items,
  loading,
  error,
  onOpen,
  onMarkAll,
}: {
  items: NotificationResponse[]
  loading: boolean
  error: string | null
  onOpen: (n: NotificationResponse) => void
  onMarkAll: () => void
}) {
  if (loading && items.length === 0) return <div className="loading-state"><span className="spinner" /> Loading…</div>
  if (error) return <div className="error-state">{error}</div>
  if (items.length === 0) {
    return (
      <div className="state-message">
        <Icon name="bell" />
        You're all caught up. New job requests, payments and updates will appear here.
      </div>
    )
  }
  const unread = items.filter((n) => !n.isRead).length
  return (
    <>
      {unread > 0 && (
        <button className="text-link" style={{ marginBottom: 10 }} onClick={onMarkAll}>
          Mark all {unread} as read
        </button>
      )}
      <div className="notification-list">
        {items.map((n) => (
          <button key={n.id} className={n.isRead ? "" : "unread"} onClick={() => onOpen(n)}>
            <span className="unread-dot" />
            <span>
              <strong>{n.title}</strong>
              <p>{n.message}</p>
              <time>{day(n.createdAt)} · {time(n.createdAt)}</time>
            </span>
          </button>
        ))}
      </div>
    </>
  )
}

export function ReceiptView({ record, workerName }: { record: WageRecord; workerName?: string }) {
  return (
    <>
      <p>Wage statement for {workerName ?? "you"}</p>
      <div className="document-preview">
        <div className="info-list" style={{ padding: 0 }}>
          <div><span>Worksite</span><strong>{record.worksiteName}</strong></div>
          <div><span>Employer</span><strong>{record.contractorName}</strong></div>
          <div><span>Role</span><strong>{record.jobTitle || "—"}</strong></div>
          <div><span>Period</span><strong>{day(record.periodStart)} – {day(record.periodEnd)}</strong></div>
          <div><span>Days worked</span><strong>{record.daysWorked ?? "—"}</strong></div>
          <div><span>Gross</span><strong>{rupees(record.grossAmount)}</strong></div>
          <div><span>Deductions</span><strong>{rupees(record.deductions)}</strong></div>
          <div><span>Net pay</span><strong>{rupees(record.netAmount)}</strong></div>
          <div><span>Status</span><strong>{record.paymentStatus}{record.paymentDate ? ` · ${day(record.paymentDate)}` : ""}</strong></div>
        </div>
      </div>
      <button className="secondary-button full-width" style={{ marginTop: 14 }} onClick={() => window.print()}>
        <Icon name="download" size={16} /> Print / save as PDF
      </button>
    </>
  )
}

export function AttendanceView({ record }: { record: AttendanceDto }) {
  const self = record.distanceMeters != null
  return (
    <>
      <p>{day(record.attendanceDate)}</p>
      <div className="info-list">
        <div><span>Worksite</span><strong>{record.worksiteName ?? "—"}</strong></div>
        <div><span>Status</span><strong className={record.status === "PRESENT" ? "green-text" : ""}>{record.status}</strong></div>
        <div><span>Check-in</span><strong>{time(record.checkIn)}</strong></div>
        <div><span>Check-out</span><strong>{time(record.checkOut)}</strong></div>
        <div><span>Hours</span><strong>{record.hoursWorked ?? "—"}</strong></div>
        <div>
          <span>Recorded by</span>
          <strong>{self ? `You (GPS, ${record.distanceMeters} m from site)` : "Your contractor"}</strong>
        </div>
        {self && <div><span>Contractor approval</span><strong>{record.approvedAt ? `Approved ${day(record.approvedAt)}` : "Waiting"}</strong></div>}
      </div>
    </>
  )
}

export function SchemeView({ scheme }: { scheme: WorkerSchemeResponse }) {
  return (
    <>
      <p>{scheme.shortDescription}</p>
      <div className="info-list">
        <div><span>Provided by</span><strong>{scheme.provider || "—"}</strong></div>
        <div><span>Who can apply</span><strong>{scheme.eligibilitySummary || "See official website"}</strong></div>
        <div><span>Benefits</span><strong>{scheme.benefitsSummary || "—"}</strong></div>
        <div><span>How to apply</span><strong>{scheme.applicationMethod || "—"}</strong></div>
      </div>
      {scheme.officialUrl && (
        <a className="primary-button full-width" href={scheme.officialUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
          Open official website <Icon name="arrow" size={16} />
        </a>
      )}
    </>
  )
}

export function SupportView() {
  return (
    <>
      <p>Help for workers on Pehchaan.</p>
      <div className="info-list">
        <div><span>Wages not paid?</span><strong>Request payment from Wages & payments; your contractor is notified.</strong></div>
        <div><span>Attendance missing?</span><strong>Mark GPS attendance at the site, or ask your contractor to record it.</strong></div>
        <div><span>National helpline (Labour)</span><strong><a href="tel:14434">14434</a> (e-Shram)</strong></div>
        <div><span>Emergency</span><strong><a href="tel:112">112</a></strong></div>
      </div>
    </>
  )
}
