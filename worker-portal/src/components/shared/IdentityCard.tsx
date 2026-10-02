import { Badge, Icon, QR } from "../AppUI"
import { portrait } from "../../data/mockData"
import { WorkerProfileDto } from "../../data/services/workerService"

export function IdentityCard({ profile }: { profile?: WorkerProfileDto | null }) {
  return (
    <div className="identity-card">
      <div className="identity-card-top">
        <span className="mini-brand">pehchaan</span>
        <span>DIGITAL WORKER ID</span>
      </div>
      <div className="identity-person">
        <img src={portrait} alt={profile?.name || "Ramesh Kumar"} />
        <div>
          <h3>{profile?.name || "Ramesh Kumar"}</h3>
          <p>Mason · Construction worker</p>
          <Badge>Verified worker</Badge>
        </div>
      </div>
      <div className="identity-bottom">
        <div>
          <span className="eyebrow">PEHCHAAN ID</span>
          <strong>{profile?.pehchaanId || "PH-2025-084729"}</strong>
          <span className="identity-place">
            <Icon name="location" size={13} /> {profile?.city ? `${profile.city}, ${profile.state}` : "Pune, Maharashtra"}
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
