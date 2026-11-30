import { Badge, Icon } from "../AppUI"
import { useEffect, useState } from "react"
import QRCode from "qrcode"
import { WEB_URL } from "../../auth/AuthProvider"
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
    profile?.category ?? "",
    `ID: ${profile?.pehchaanId ?? "Pending verification"}`,
    profile?.pehchaanId ? `Verify: ${verifyUrl(profile.pehchaanId)}` : "",
    place,
    STATUS_LABEL[profile?.verificationStatus ?? ""] ?? "",
    "",
    "Your identity. Your work. Your future.",
  ].join("\n")
}

export const initialsOf = (name?: string | null) =>
  (name || "?").split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase()

/** Public page anyone can open (or scan) to check this ID: /verify/<pehchaanId> on the web app. */
export function verifyUrl(pehchaanId: string) {
  const base = WEB_URL || window.location.origin
  return `${base}/verify/${encodeURIComponent(pehchaanId)}`
}

function VerifyQR({ pehchaanId }: { pehchaanId: string | null | undefined }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    if (!pehchaanId) return
    QRCode.toDataURL(verifyUrl(pehchaanId), { margin: 0, width: 160, color: { dark: "#243a40", light: "#ffffff00" } })
      .then(setSrc)
      .catch(() => setSrc(null))
  }, [pehchaanId])
  if (!pehchaanId || !src) return <span className="qr" aria-hidden="true" style={{ opacity: 0.25 }} />
  return (
    <a href={verifyUrl(pehchaanId)} target="_blank" rel="noopener noreferrer" title="Scan or open to verify this ID">
      <img src={src} alt={`QR code to verify ${pehchaanId}`} style={{ width: 66, height: 66 }} />
    </a>
  )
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
        <span className="avatar-initials" style={{ width: 54, height: 54, fontSize: 18, flexShrink: 0 }} aria-hidden="true">
          {initialsOf(profile?.name)}
        </span>
        <div>
          <h3>{profile?.name || "Loading…"}</h3>
          <p>{profile?.category || "Worker"}</p>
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
        <VerifyQR pehchaanId={profile?.pehchaanId} />
      </div>
      <div className="identity-stripe">
        One identity. A lifetime of possibilities.
      </div>
    </div>
  )
}
