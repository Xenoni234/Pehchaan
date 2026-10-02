import {
  useEffect,
  useId,
  type ReactNode,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react"

export type IconName = "home" | "identity" | "work" | "calendar" | "wallet" | "skill" | "document" | "shield" | "opportunity" | "arrow" | "chevron" | "bell" | "globe" | "help" | "logout" | "check" | "download" | "share" | "location" | "plus" | "close" | "menu" | "phone" | "users" | "search" | "settings" | "copy" | "grid" | "filter" | "eye" | "back" | "building" | "chart" | "mail" | "upload" | "heart"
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
        <path d="m3 10 9-7 9 7v10H3Z" />
        <path d="M9 20v-7h6v7" />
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
    skill: <path d="m12 3 3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1Z" />,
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
    bell: <path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4Zm5 3h4" />,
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
    logout: <path d="M9 4H4v16h5m5-13 5 5-5 5m-6-5h11" />,
    check: <path d="m5 12 4 4L19 6" />,
    download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />,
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
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3m1-16a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),
    settings: (
      <>
        <path d="m9 3-1 3-3 1 1 3-3 2 3 2-1 3 3 1 1 3h6l1-3 3-1-1-3 3-2-3-2 1-3-3-1-1-3Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    copy: (
      <>
        <rect x="8" y="8" width="12" height="13" rx="2" />
        <path d="M16 8V3H3v13h5" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    filter: <path d="M3 4h18l-7 8v7l-4 2v-9Z" />,
    eye: (
      <>
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    back: <path d="M20 12H4m6-6-6 6 6 6" />,
    building: (
      <>
        <path d="M4 21V3h12v18M16 10h4v11M2 21h20M8 7h4m-4 4h4m-4 4h4m-4 6v-3h4v3" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18M7 16v-4m5 4V8m5 8V5" />
      </>
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 6 9 7 9-7" />
      </>
    ),
    upload: <path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5" />,
    heart: <path d="M12 21 3 12a5 5 0 0 1 9-6 5 5 0 0 1 9 6Z" />,
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
export function Logo({
  compact = false,
  light = false,
}: {
  compact?: boolean
  light?: boolean
}) {
  return (
    <div className={`brand ${light ? "brand-light" : ""}`}>
      <svg
        viewBox="0 0 32 32"
        className="brand-mark"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M7 26V14a9 9 0 0 1 18 0v12M12 25V14a4 4 0 0 1 8 0v12M16 16v10M3 19v-5a13 13 0 0 1 26 0v5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span>
          Pehchaan<small>YOUR IDENTITY. YOUR FUTURE.</small>
        </span>
      )}
    </div>
  )
}
export function Text({
  as: Tag = "p",
  variant = "body",
  children,
  className = "",
}: {
  as?: "p" | "h1" | "h2" | "h3" | "h4" | "span"
  variant?: string
  children: ReactNode
  className?: string
}) {
  return <Tag className={`type-${variant} ${className}`}>{children}</Tag>
}
export function Button({
  variant = "primary",
  icon,
  endIcon,
  loading = false,
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger"
  icon?: IconName
  endIcon?: IconName
  loading?: boolean
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`button button-${variant} ${className}`}
      aria-busy={loading}
    >
      {loading ? (
        <span className="spinner" />
      ) : (
        icon && <Icon name={icon} size={18} />
      )}
      <span>{children}</span>
      {endIcon && <Icon name={endIcon} size={16} />}
    </button>
  )
}
export function IconButton({
  icon,
  label,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName
  label: string
}) {
  return (
    <button
      {...props}
      aria-label={label}
      title={label}
      className={`icon-button ${props.className || ""}`}
    >
      <Icon name={icon} />
    </button>
  )
}
export function Field({
  label,
  hint,
  error,
  icon,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
  icon?: IconName
}) {
  const uid = useId()
  const id = props.id || uid
  return (
    <div className={`field ${error ? "field-error" : ""}`}>
      <label htmlFor={id}>
        {label}
        {props.required && <span className="required"> *</span>}
      </label>
      <div className={`input-wrap ${icon ? "has-icon" : ""}`}>
        {icon && <Icon name={icon} size={18} />}
        <input
          {...props}
          id={id}
          aria-invalid={!!error}
          aria-describedby={hint || error ? `${id}-help` : undefined}
        />
      </div>
      {(hint || error) && (
        <span
          id={`${id}-help`}
          className={error ? "field-message error-text" : "field-message"}
        >
          {error || hint}
        </span>
      )}
    </div>
  )
}
export function Select({
  label,
  options,
  hint,
  error,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  options: string[]
  hint?: string
  error?: string
}) {
  const uid = useId()
  const id = props.id || uid
  return (
    <div className={`field ${error ? "field-error" : ""}`}>
      <label htmlFor={id}>
        {label}
        {props.required && <span className="required"> *</span>}
      </label>
      <select
        {...props}
        id={id}
        aria-invalid={!!error}
        aria-describedby={hint || error ? `${id}-help` : undefined}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {(hint || error) && (
        <span id={`${id}-help`} className="field-message">
          {error || hint}
        </span>
      )}
    </div>
  )
}
export function Textarea({
  label,
  hint,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  hint?: string
}) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea {...props} id={id} />
      {hint && <span className="field-message">{hint}</span>}
    </div>
  )
}
export function Check({
  label,
  radio = false,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string
  radio?: boolean
}) {
  return (
    <label className="check-control">
      <input {...props} type={radio ? "radio" : "checkbox"} />
      <span>{label}</span>
    </label>
  )
}
export function Toggle({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <label className={`toggle-control ${disabled ? "disabled" : ""}`}>
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle-track" />
    </label>
  )
}
export function FileUpload({
  onFile,
  file,
  label = "Upload document",
}: {
  onFile: (file: File) => void
  file?: string
  label?: string
}) {
  const id = useId()
  return (
    <label className="file-upload" htmlFor={id}>
      <Icon name={file ? "document" : "upload"} size={28} />
      <strong>{file || label}</strong>
      <span>
        {file
          ? "Select to replace · Saved in this session"
          : "Choose a PDF, JPG or PNG · up to 5 MB"}
      </span>
      <input
        id={id}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={(e) => {
          if (e.target.files?.[0]) onFile(e.target.files[0])
        }}
      />
    </label>
  )
}
export type Tone = "success" | "warning" | "error" | "info" | "neutral"
const statusTones: Record<string, Tone> = {
  Verified: "success",
  Active: "success",
  Completed: "neutral",
  Present: "success",
  Absent: "error",
  "Half Day": "warning",
  Paid: "success",
  Processing: "info",
  Submitted: "info",
  "Under Review": "warning",
  "Action Required": "warning",
  Approved: "success",
  Rejected: "error",
  Pending: "warning",
  Information: "info",
  Eligible: "success",
  "Application Started": "info",
  "Not Eligible": "neutral",
  "Not verified": "neutral",
}
type BadgeProps = {
  children: ReactNode
  tone?: Tone
}
export function Badge({ children, tone }: BadgeProps) {
  const t = tone || statusTones[String(children)] || "neutral"
  return (
    <span className={`badge badge-${t}`}>
      <span className="badge-dot" />
      {children}
    </span>
  )
}
export function Alert({
  title,
  children,
  tone = "info",
}: {
  title?: string
  children: ReactNode
  tone?: Tone
}) {
  return (
    <div
      className={`alert alert-${tone}`}
      role={tone === "error" ? "alert" : "note"}
    >
      <Icon
        name={
          tone === "success" ? "check" : tone === "error" ? "help" : "shield"
        }
        size={19}
      />
      <div>
        {title && <strong>{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  )
}
export function Card({
  children,
  className = "",
  title,
  action,
}: {
  children: ReactNode
  className?: string
  title?: string
  action?: ReactNode
}) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <div className="card-heading">
          <Text as="h2" variant="h4">
            {title}
          </Text>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
export function StatCard({
  label,
  value,
  note,
  icon,
  tone = "info",
}: {
  label: string
  value: string
  note?: string
  icon: IconName
  tone?: Tone
}) {
  return (
    <Card className="stat-card">
      <div>
        <Text variant="body-small">{label}</Text>
        <Text variant="h2" as="p">
          {value}
        </Text>
        {note && <Text variant="caption">{note}</Text>}
      </div>
      <span className={`stat-icon tone-${tone}`}>
        <Icon name={icon} size={22} />
      </span>
    </Card>
  )
}
export function Tabs({
  items,
  value,
  onChange,
  counts,
}: {
  items: string[]
  value: string
  onChange: (v: string) => void
  counts?: Record<string, number>
}) {
  return (
    <div className="tabs" role="tablist">
      {items.map((item, i) => (
        <button
          key={item}
          role="tab"
          aria-selected={value === item}
          className={value === item ? "selected" : ""}
          onClick={() => onChange(item)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              const idx =
                (i + (e.key === "ArrowRight" ? 1 : -1) + items.length) %
                items.length
              onChange(items[idx])
              ;(e.currentTarget.parentElement?.children[
                idx
              ] as HTMLElement)?.focus()
            }
          }}
        >
          {item}
          {counts && <span>{counts[item] ?? 0}</span>}
        </button>
      ))}
    </div>
  )
}
export function Avatar({
  name = "Ramesh Kumar",
  size = "medium",
  photo = "/images/worker-portrait.jpg",
}: {
  name?: string
  size?: "small" | "medium" | "large"
  photo?: string
}) {
  return (
    <span className={`avatar avatar-${size}`}>
      {photo ? (
        <img src={photo} alt={name} />
      ) : (
        name
          .split(" ")
          .map((w) => w[0])
          .slice(0, 2)
          .join("")
      )}
    </span>
  )
}
export function IDCard({
  name = "Ramesh Kumar",
  id = "PEH-MH-7K29Q4",
  status = "Verified",
  photo = "/images/worker-portrait.jpg",
  onCopy,
  compact = false,
}: {
  name?: string
  id?: string
  status?: string
  photo?: string
  onCopy: (id: string) => void
  compact?: boolean
}) {
  return (
    <div className={`pehchaan-id ${compact ? "id-compact" : ""}`}>
      <div className="id-top">
        <Logo />
        <span>LIVELIHOOD IDENTITY</span>
      </div>
      <div className="id-person">
        <Avatar name={name} size="large" photo={photo} />
        <div>
          <Text as="h3" variant="h3">
            {name}
          </Text>
          <Text variant="body-small">Construction worker</Text>
          <Badge>{status}</Badge>
        </div>
      </div>
      <div className="id-details">
        <div>
          <Text variant="caption">PEHCHAAN ID</Text>
          <strong>{id}</strong>
          <Button variant="ghost" icon="copy" onClick={() => onCopy(id)}>
            Copy ID
          </Button>
        </div>
        <div
          className="qr-placeholder"
          aria-label="QR code placeholder, not scannable"
        >
          <Icon name="grid" size={40} />
          <span>QR PLACEHOLDER</span>
        </div>
      </div>
      <div className="id-footer">
        <Icon name="shield" size={14} />
        <span>Your identity. Across jobs. Across a lifetime.</span>
      </div>
    </div>
  )
}
export function PageHeading({
  eyebrow = "WORKER WORKSPACE",
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <Text variant="label" className="eyebrow">
          {eyebrow}
        </Text>
        <Text variant="h1" as="h1">
          {title}
        </Text>
        <Text variant="body">{description}</Text>
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  )
}
export function EmptyState({
  title = "No records found",
  description = "Try adjusting your filters.",
  action,
}: {
  title?: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <Icon name="search" size={32} />
      <Text as="h3" variant="h4">
        {title}
      </Text>
      <Text variant="body-small">{description}</Text>
      {action}
    </div>
  )
}
export function Pagination({
  page,
  totalPages,
  onChange,
  total,
}: {
  page: number
  totalPages: number
  onChange: (v: number) => void
  total: number
}) {
  return (
    <div className="pagination">
      <Text variant="caption">
        {total} records · Page {page} of {totalPages}
      </Text>
      <div>
        <IconButton
          icon="back"
          label="Previous page"
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
        />
        {Array.from({ length: totalPages }, (_, i) => (
          <button
            key={i}
            className={page === i + 1 ? "current" : ""}
            onClick={() => onChange(i + 1)}
            aria-label={`Page ${i + 1}`}
            aria-current={page === i + 1 ? "page" : undefined}
          >
            {i + 1}
          </button>
        ))}
        <IconButton
          icon="arrow"
          label="Next page"
          disabled={page === totalPages}
          onClick={() => onChange(page + 1)}
        />
      </div>
    </div>
  )
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  wide?: boolean
}) {
  const id = useId()
  useEffect(() => {
    const prev = document.activeElement as HTMLElement
    const old = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const dialog = document.getElementById(id)
    dialog?.querySelector<HTMLElement>("button,input,select")?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (e.key !== "Tab") return
      const els = dialog?.querySelectorAll<HTMLElement>(
        "button:not(:disabled),input,select,textarea,a[href]",
      )
      if (!els?.length) return
      const first = els[0],
        last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener("keydown", key)
    return () => {
      document.body.style.overflow = old
      document.removeEventListener("keydown", key)
      prev?.focus()
    }
  }, [])
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        id={id}
        className={`modal ${wide ? "modal-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-heading">
          <h2 id={`${id}-title`} className="type-h3">
            {title}
          </h2>
          <IconButton icon="close" label="Close dialog" onClick={onClose} />
        </div>
        <div className="modal-content">{children}</div>
      </section>
    </div>
  )
}
export default Button
