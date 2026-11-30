import { Icon } from "../AppUI"
import type { WageRecord } from "../../data/services/wageService"

export interface PaymentItem {
  id?: string
  title: string
  project: string
  date: string
  amount: string
  status: string
}

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

/** Maps wage records from the API to rows for <PaymentList>. */
export function toPaymentItems(wages: WageRecord[]): PaymentItem[] {
  return wages.map((w) => ({
    id: w.id,
    title: "Wage payment",
    project: w.worksiteName,
    date: fmtDate(w.paymentDate || w.periodEnd),
    amount: `₹${Number(w.netAmount).toLocaleString("en-IN")}`,
    status: w.paymentStatus,
  }))
}

export function PaymentList({ 
  filter, 
  isOverview, 
  onViewReceipt,
  items = []
}: { 
  filter: string
  isOverview: boolean
  onViewReceipt?: (item: PaymentItem) => void
  items?: PaymentItem[]
}) {
  return (
    <div className="payment-list">
      {items
        .filter((item) => {
          if (filter === "All payments") return true
          if (filter === "Paid") return item.status.toUpperCase() === "PAID"
          if (filter === "Pending") return item.status.toUpperCase() === "PENDING"
          return true
        })
        .map((item, i) => (
          <div className="payment-row" key={i + item.date}>
            <span className="payment-icon">
              <Icon name="wallet" size={18} />
            </span>
            <div>
              <strong>{item.title}</strong>
              <span>
                {isOverview
                  ? item.date
                  : `${item.project} · ${item.date}`}
              </span>
            </div>
            <div className="payment-amount">
              <strong>{item.amount}</strong>
              <span className={item.status.toUpperCase() === "PAID" ? "paid" : "pending"}>
                <Icon name={item.status.toUpperCase() === "PAID" ? "check" : "calendar"} size={11} /> {item.status}
              </span>
            </div>
            {!isOverview && onViewReceipt && (
              <button
                className="icon-button"
                aria-label={`View payment on ${item.date}`}
                onClick={() => onViewReceipt(item)}
              >
                <Icon name="chevron" size={17} />
              </button>
            )}
          </div>
        ))}
      {items.length === 0 && (
        <div className="empty-state">
          <Icon name="wallet" />
          <h3>No payment records</h3>
          <p>You don't have any payment records yet.</p>
        </div>
      )}
      {items.length > 0 && filter === "Pending" && items.filter(i => i.status.toUpperCase() === "PENDING").length === 0 && (
        <div className="empty-state">
          <Icon name="check" />
          <h3>You're all caught up</h3>
          <p>No pending payments for this period.</p>
        </div>
      )}
    </div>
  )
}
