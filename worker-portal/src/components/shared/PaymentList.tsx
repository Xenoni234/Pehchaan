import { Icon } from "../AppUI"
import { transactions } from "../../data/mockData"

export interface PaymentItem {
  title: string
  project: string
  date: string
  amount: string
  status: string
}

export function PaymentList({ 
  filter, 
  isOverview, 
  onViewReceipt,
  items = transactions
}: { 
  filter: string
  isOverview: boolean
  onViewReceipt?: (date: string) => void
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
                onClick={() => onViewReceipt(item.date)}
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
