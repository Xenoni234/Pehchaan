import { type ReactNode } from "react"

export type IconName = "home" | "identity" | "work" | "calendar" | "wallet" | "skill" | "document" | "shield" | "opportunity" | "arrow" | "chevron" | "bell" | "globe" | "help" | "logout" | "check" | "download" | "share" | "location" | "plus" | "close" | "menu" | "phone" | "users" | "mic"

export function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: IconName
  size?: number
  className?: string
}) {
  const paths: Record<IconName, ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
        <path d="M9 21v-8h6v8" />
      </>
    ),
    identity: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8" cy="10" r="2" />
        <path d="M5 16c0-4 6-4 6 0m3-6h4m-4 4h4" />
      </>
    ),
    work: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V4h8v3M3 12c5 4 13 4 18 0m-9 0v4" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4m10-4v4M3 11h18m-14 4h2m3 0h2m3 0h1m-11 3h2m3 0h2" />
      </>
    ),
    wallet: (
      <>
        <path d="M20 8V5H5a2 2 0 0 0 0 4h16v11H5a2 2 0 0 1-2-2V7" />
        <path d="M21 12h-6v5h6m-3-3h.1" />
      </>
    ),
    skill: (
      <>
        <path d="m12 3 3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1Z" />
      </>
    ),
    document: (
      <>
        <path d="M14 3H5v18h14V8Zm0 0v5h5M8 12h8m-8 4h6" />
      </>
    ),
    shield: (
      <>
        <path d="m12 3 9 4v5c0 5-5 8-9 10-4-2-9-5-9-10V7Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    opportunity: (
      <>
        <path d="M9 17h6m-5 4h4M8 14a7 7 0 1 1 8 0l-1 3H9Z" />
      </>
    ),
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    chevron: <path d="m9 5 7 7-7 7" />,
    bell: (
      <>
        <path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4Zm5 3h4" />
      </>
    ),
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12h18" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9a3 3 0 1 1 4 3c-1 0-1 2-1 2m0 3h.01" />
      </>
    ),
    logout: (
      <>
        <path d="M9 4H4v16h5m5-13 5 5-5 5m-6-5h11" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
      </>
    ),
    share: (
      <>
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="m9 10 6-4M9 14l6 4" />
      </>
    ),
    location: (
      <>
        <path d="M19 10c0 6-7 11-7 11S5 16 5 10a7 7 0 1 1 14 0Z" />
        <circle cx="12" cy="10" r="2" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    phone: <path d="m5 3 4 4-2 3c1 3 4 6 7 7l3-2 4 4c-2 6-7 3-12-2S1 5 5 3Z" />,
    mic: (
      <>
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3m1-16a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2" />
      </>
    ),
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

export function Logo() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M7 26V14a9 9 0 0 1 18 0v12M12 25V14a4 4 0 0 1 8 0v12M16 16v10"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M3 19v-5a13 13 0 0 1 26 0v5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span>
        Pehchaan<span className="brand-tag">YOUR WORK. YOUR WORTH.</span>
      </span>
    </div>
  )
}

export function Badge({
  children,
  neutral = false,
  destructive = false,
  warning = false,
}: {
  children: ReactNode
  neutral?: boolean
  destructive?: boolean
  warning?: boolean
}) {
  const className = `badge ${neutral ? "neutral" : ""} ${destructive ? "destructive" : ""} ${warning ? "warning" : ""}`.trim()
  return (
    <span className={className}>
      {!neutral && !destructive && !warning && <Icon name="check" size={12} />} {children}
    </span>
  )
}

export function SectionHead({
  title,
  link,
  onClick,
}: {
  title: string
  link?: string
  onClick?: () => void
}) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {link && (
        <button className="text-link" onClick={onClick}>
          {link}
          <Icon name="arrow" size={16} />
        </button>
      )}
    </div>
  )
}

export function QR() {
  return (
    <svg viewBox="0 0 29 29" className="qr" aria-label="Illustrative QR code">
      <rect width="29" height="29" fill="white" />
      {[
        [2, 2],
        [20, 2],
        [2, 20],
      ].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <rect x={x} y={y} width="7" height="7" fill="#263b3e" />
          <rect x={x + 1} y={y + 1} width="5" height="5" fill="white" />
          <rect x={x + 2} y={y + 2} width="3" height="3" fill="#263b3e" />
        </g>
      ))}
      {Array.from({ length: 110 }, (_, i) => {
        const x = 2 + ((i * 7) % 25),
          y = 2 + ((i * 11 + Math.floor(i / 7) * 3) % 25)
        return (x < 10 && y < 10) ||
          (x > 18 && y < 10) ||
          (x < 10 && y > 18) ? null : (
          <rect key={i} x={x} y={y} width="1.3" height="1.3" fill="#263b3e" />
        )
      })}
    </svg>
  )
}
