import { useOutletContext } from "react-router-dom"
import { Icon, SectionHead } from "../../components/AppUI"
import { IdentityCard, identityText } from "../../components/shared/IdentityCard"
import { WorkerContextType } from "../../layouts/WorkerLayout"

export default function MyIdentity() {
  const { setModal, notify, profile } = useOutletContext<WorkerContextType>()

  const download = () => {
    const blob = new Blob(
      [
        identityText(profile),
      ],
      { type: "text/plain" },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `Pehchaan-${(profile?.name || "ID").replace(/\s+/g, "-")}.txt`
    a.click()
    URL.revokeObjectURL(url)
    notify("Your identity details have been downloaded.")
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MY WORKER WORKSPACE</span>
          <h1>My identity</h1>
          <p>Your experience. Your identity. Always with you.</p>
        </div>
      </div>
      <div className="detail-grid">
        <section className="panel identity-detail">
          <SectionHead title="Your digital identity" />
          <IdentityCard profile={profile} />
          <div className="identity-actions">
            <button onClick={download}>
              <Icon name="download" size={16} /> Download ID
            </button>
            <button onClick={() => setModal("Share your Pehchaan")}>
              <Icon name="share" size={16} /> Share ID
            </button>
          </div>
          <p className="muted">
            Your persistent identity stays with you, across jobs and
            locations.
          </p>
        </section>
        <section className="panel">
          <SectionHead
            title="Personal information"
            link="Edit profile"
            onClick={() => setModal("Edit profile")}
          />
          <div className="info-list">
            {[
              ["Full name", profile?.name || "—"],
              ["Pehchaan ID", profile?.pehchaanId || "Pending verification"],
              ["Verification", profile?.verificationStatus === "VERIFIED" ? "Verified" : profile?.verificationStatus === "REJECTED" ? "Rejected" : "Pending"],
              ["Location", profile?.city ? [profile.city, profile.state].filter(Boolean).join(", ") : "—"],
              ["Email", profile?.email || "—"],
              ["Mobile number", profile?.phone ? `+91 •••••• ${profile.phone.slice(-4)}` : "—"],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
