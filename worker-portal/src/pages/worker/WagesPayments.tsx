import { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { SectionHead } from "../../components/AppUI"
import { PaymentList, PaymentItem } from "../../components/shared/PaymentList"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { wageService, WageRecord } from "../../data/services/wageService"
import { Icon } from "../../components/AppUI"

export default function WagesPayments() {
  const [filter, setFilter] = useState("All payments")
  const { setModal } = useOutletContext<WorkerContextType>()
  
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
  }, [])

  // Derive stats
  const pendingAmount = wages
    .filter(w => w.paymentStatus === "PENDING")
    .reduce((acc, curr) => acc + curr.netAmount, 0)

  const receivedAmount = wages
    .filter(w => w.paymentStatus === "PAID")
    .reduce((acc, curr) => acc + curr.netAmount, 0)
    
  const totalEarnings = pendingAmount + receivedAmount

  // Map to PaymentItem expected by UI
  const paymentItems: PaymentItem[] = wages.map(w => ({
    title: "Wage payment",
    project: w.worksiteName,
    date: w.paymentDate ? new Date(w.paymentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric'}) : new Date(w.periodEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric'}),
    amount: `₹${w.netAmount.toLocaleString('en-IN')}`,
    status: w.paymentStatus
  }))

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
          <h1>Wages & payments</h1>
          <p>Clarity on what you earn and what you receive.</p>
        </div>
      </div>
      <div className="earnings-summary">
        <div>
          <span>Total earnings</span>
          <strong>₹{totalEarnings.toLocaleString('en-IN')}</strong>
        </div>
        <div>
          <span>Received</span>
          <strong>₹{receivedAmount.toLocaleString('en-IN')}</strong>
        </div>
        <div>
          <span>Pending payments</span>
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
          onViewReceipt={(date) => setModal(`Payment receipt · ${date}`)}
        />
      </section>
    </>
  )
}
