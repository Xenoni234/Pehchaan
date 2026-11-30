import { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { SectionHead } from "../../components/AppUI"
import { PaymentList, toPaymentItems } from "../../components/shared/PaymentList"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { wageService, WageRecord } from "../../data/services/wageService"
import { Icon } from "../../components/AppUI"
import PayoutRequest from "../../components/shared/PayoutRequest"

export default function WagesPayments() {
  const [filter, setFilter] = useState("All payments")
  const { showReceipt, notify, t } = useOutletContext<WorkerContextType>()
  const [reloadKey, setReloadKey] = useState(0)
  
  const [wages, setWages] = useState<WageRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const fetchWages = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await wageService.getMyWages()
        if (mounted) {
          setWages(response.wages)
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || "Failed to load wage records.")
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }
    fetchWages()
    return () => { mounted = false }
  }, [reloadKey])

  // Derive stats
  const pendingAmount = wages
    .filter(w => w.paymentStatus === "PENDING")
    .reduce((acc, curr) => acc + curr.netAmount, 0)

  const receivedAmount = wages
    .filter(w => w.paymentStatus === "PAID")
    .reduce((acc, curr) => acc + curr.netAmount, 0)
    
  const totalEarnings = pendingAmount + receivedAmount

  // Map to PaymentItem expected by UI
  const paymentItems = toPaymentItems(wages)

  if (loading) {
    return (
      <div className="panel" style={{ padding: "40px", textAlign: "center", color: "#666" }}>
        <p>Loading wage records...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="panel" style={{ padding: "40px", textAlign: "center", color: "#d93025" }}>
        <Icon name="close" size={24} />
        <p>{error}</p>
      </div>
    )
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MY WORKER WORKSPACE</span>
          <h1>{t("Wages & payments")}</h1>
          <p>{t("Clarity on what you earn and what you receive.")}</p>
        </div>
      </div>
      <PayoutRequest notify={notify} onRequested={() => setReloadKey((k) => k + 1)} />
      <div className="earnings-summary">
        <div>
          <span>{t("Total earnings")}</span>
          <strong>₹{totalEarnings.toLocaleString('en-IN')}</strong>
        </div>
        <div>
          <span>{t("Received")}</span>
          <strong>₹{receivedAmount.toLocaleString('en-IN')}</strong>
        </div>
        <div>
          <span>{t("Pending payments")}</span>
          <strong>₹{pendingAmount.toLocaleString('en-IN')}</strong>
        </div>
      </div>
      <section className="panel">
        <SectionHead title="Payment history" />
        <div className="filter-tabs">
          {["All payments", "Paid", "Pending"].map((f) => (
            <button
              key={f}
              className={f === filter ? "selected" : ""}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <PaymentList 
          filter={filter} 
          isOverview={false} 
          items={paymentItems}
          onViewReceipt={(item) => {
            const record = wages.find((w) => w.id === item.id)
            if (record) showReceipt(record)
          }}
        />
      </section>
    </>
  )
}
