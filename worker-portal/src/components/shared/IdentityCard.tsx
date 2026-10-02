import { Badge, Icon, QR } from "../AppUI"
import { portrait } from "../../data/mockData"
import { WorkerProfileDto } from "../../data/services/workerService"

const STATUS_LABEL: Record<string, string> = {
  VERIFIED: "Verified worker",
  PENDING: "Verification pending",
  REJECTED: "Verification rejected",
}

/** Plain-text copy of the ID card for the "download" buttons. */
export function identityText(profile?: WorkerProfileDto | null) {
  const place = profile?.city ? `${profile.city}, ${profile.state ?? ""}` : ""
  return [
    "PEHCHAAN — DIGITAL WORKER ID",
    profile?.name ?? "",
    `ID: ${profile?.pehchaanId ?? "Pending verification"}`,
    place,
    STATUS_LABEL[profile?.verificationStatus ?? ""] ?? "",
    "",
    "Your identity. Your work. Your future.",
  ].join("\n")
}

export function IdentityCard({ profile }: { profile?: WorkerProfileDto | null }) {
  const status = profile?.verificationStatus ?? "PENDING"
  return (
    <div className="identity-card">
      <div className="identity-card-top">
        <span className="mini-brand">pehchaan</span>
        <span>DIGITAL WORKER ID</span>
      </div>
      <div className="identity-person">
        <img src={portrait} alt={profile?.name || "Worker"} />
        <div>
          <h3>{profile?.name || "Loading…"}</h3>
          <p>Construction worker</p>
          <Badge>{STATUS_LABEL[status] ?? status}</Badge>
        </div>
      </div>
      <div className="identity-bottom">
        <div>
          <span className="eyebrow">PEHCHAAN ID</span>
          <strong>{profile?.pehchaanId || "Pending verification"}</strong>
          <span className="identity-place">
            <Icon name="location" size={13} /> {profile?.city ? `${profile.city}, ${profile.state ?? ""}` : "—"}
          </span>
        </div>
        <QR />
      </div>
      <div className="identity-stripe">
        One identity. A lifetime of possibilities.
      </div>
    </div>
  )
}
