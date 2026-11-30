import { useEffect, useState } from "react"
import { useOutletContext } from "react-router-dom"
import { SectionHead } from "../../components/AppUI"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { AttendanceService, AttendanceDto } from "../../data/services/attendanceService"
import SiteCheckIn from "../../components/shared/SiteCheckIn"

const monthYearFormatter = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })

export default function Attendance() {
  const { showAttendance, notify, t } = useOutletContext<WorkerContextType>()
  const [reloadKey, setReloadKey] = useState(0)
  const [attendance, setAttendance] = useState<AttendanceDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    AttendanceService.getMyAttendance()
      .then(res => {
        setAttendance(res.attendance)
        setLoading(false)
      })
      .catch(err => {
        console.error("Failed to fetch attendance:", err)
        setError("Failed to load attendance data.")
        setLoading(false)
      })
  }, [reloadKey])

  if (loading) {
    return <div style={{ padding: '2rem' }}>Loading attendance data...</div>
  }

  if (error) {
    return <div style={{ padding: '2rem', color: 'red' }}>{error}</div>
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MY WORKER WORKSPACE</span>
          <h1>{t("Attendance")}</h1>
          <p>{t("Every working day counts. Keep track of yours.")}</p>
        </div>
      </div>

      <SiteCheckIn notify={notify} onMarked={() => setReloadKey((k) => k + 1)} />

      {(() => {
        const todayIso = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())
        const open = attendance.find((r) => r.attendanceDate === todayIso && r.checkIn && !r.checkOut)
        if (!open) return null
        return (
          <div className="work-banner success" style={{ alignItems: "center" }}>
            <div style={{ flex: 1 }}>
              <strong>Checked in at {new Date(open.checkIn as string).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</strong>
              {open.worksiteName ?? "Your site"} — check out when you finish so your hours are recorded.
            </div>
            <button
              className="primary-button"
              onClick={async () => {
                try {
                  const res = await AttendanceService.checkOut(open.id)
                  notify(`Checked out. ${res.hoursWorked} hours recorded.`)
                  setReloadKey((k) => k + 1)
                } catch (err) {
                  notify((err as Error).message)
                }
              }}
            >
              {t("Check out")}
            </button>
          </div>
        )
      })()}

      {attendance.length === 0 ? (
        <section className="panel spaced">
          <p className="muted">No attendance records found.</p>
        </section>
      ) : (
        <section className="panel">
          <SectionHead title="Recent Attendance" />
          <div className="attendance-summary">
            <div>
              <strong>{attendance.filter(a => a.status === 'PRESENT').length}</strong>
              <span>Days present</span>
            </div>
            <div>
              <strong>{attendance.filter(a => a.status === 'ABSENT').length}</strong>
              <span>Days absent</span>
            </div>
            <div>
              <strong>{attendance.filter(a => a.status === 'LEAVE' || a.status === 'HALF_DAY').length}</strong>
              <span>Other</span>
            </div>
          </div>
          
          {/* We simplify the calendar to a list to accurately reflect all backend data 
              while keeping the visual aesthetics of records. Or we can render them as cards.
              To preserve exact visual language without building a complex multi-month dynamic calendar,
              we present the most recent 30 records using the calendar-cell styling as a horizontal/wrapped flex or grid. */}
          
          <div className="calendar-grid" style={{ marginTop: '2rem' }}>
             {/* Using the calendar grid to show recent records rather than a strict 7-day calendar layout which requires exact month padding */}
            {attendance.slice(0, 31).map((record, i) => {
              const d = new Date(record.attendanceDate)
              const isPresent = record.status === 'PRESENT'
              return (
                <button
                  key={record.id}
                  className={`calendar-cell ${isPresent ? "present" : ""}`}
                  onClick={() => showAttendance(record)}
                >
                  {d.getDate()}
                  <small>{record.status}</small>
                </button>
              )
            })}
          </div>
          <div className="calendar-legend">
            <span>
              <i className="status-dot" /> Present
            </span>
            <span>Attendance is verified by your contractor.</span>
          </div>
        </section>
      )}
    </>
  )
}
