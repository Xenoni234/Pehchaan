import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Icon, Badge } from "../../components/AppUI"
import { contractorWageService, ContractorWageResponse, ContractorWageUpdateRequest, ContractorWageCreateRequest } from "../../data/services/contractorWageService"
import { contractorWorkforceService, WorkforceResponse } from "../../data/services/contractorWorkforceService"
import { formatCurrency } from "../../utils/formatters"
import { useOutletContext } from "react-router-dom"
import { ContractorContextType } from "../../layouts/ContractorLayout"

export default function ContractorWageDetail() {
  const { wageId } = useParams<{ wageId: string }>()
  const navigate = useNavigate()
  const { notify } = useOutletContext<ContractorContextType>()
  const isNew = wageId === "new"

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const [employments, setEmployments] = useState<WorkforceResponse[]>([])
  
  const [formData, setFormData] = useState({
    employmentId: "",
    periodStart: "",
    periodEnd: "",
    daysWorked: "",
    hoursWorked: "",
    grossAmount: "",
    deductions: "",
    netAmount: "",
    paymentStatus: "PENDING",
    paymentDate: ""
  })

  useEffect(() => {
    if (isNew) {
      loadEmployments()
    } else {
      loadWage()
    }
  }, [wageId])

  const loadEmployments = async () => {
    try {
      const data = await contractorWorkforceService.getWorkforce()
      setEmployments(data.workforce)
    } catch (err) {
      console.error(err)
      setError("Failed to load employments")
    }
  }

  const loadWage = async () => {
    try {
      const data = await contractorWageService.getWageById(wageId!)
      setFormData({
        employmentId: data.employmentId,
        periodStart: data.periodStart,
        periodEnd: data.periodEnd,
        daysWorked: data.daysWorked?.toString() || "",
        hoursWorked: data.hoursWorked?.toString() || "",
        grossAmount: data.grossAmount.toString(),
        deductions: data.deductions?.toString() || "0",
        netAmount: data.netAmount.toString(),
        paymentStatus: data.paymentStatus,
        paymentDate: data.paymentDate || ""
      })
    } catch (err) {
      console.error(err)
      setError("Failed to load wage record")
    } finally {
      setLoading(false)
    }
  }

  // Calculate net amount automatically when gross or deductions change
  useEffect(() => {
    const gross = parseFloat(formData.grossAmount) || 0
    const deductions = parseFloat(formData.deductions) || 0
    if (gross >= 0 && deductions >= 0) {
      const net = gross - deductions
      if (net !== parseFloat(formData.netAmount)) {
        setFormData(prev => ({ ...prev, netAmount: net.toString() }))
      }
    }
  }, [formData.grossAmount, formData.deductions])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError("")

    try {
      if (isNew) {
        const payload: ContractorWageCreateRequest = {
          employmentId: formData.employmentId,
          periodStart: formData.periodStart,
          periodEnd: formData.periodEnd,
          daysWorked: formData.daysWorked ? parseInt(formData.daysWorked) : undefined,
          hoursWorked: formData.hoursWorked ? parseFloat(formData.hoursWorked) : undefined,
          grossAmount: parseFloat(formData.grossAmount),
          deductions: formData.deductions ? parseFloat(formData.deductions) : 0,
          netAmount: parseFloat(formData.netAmount)
        }
        await contractorWageService.createWage(payload)
        notify("Wage record created successfully")
        navigate("/contractor/wages")
      } else {
        const payload: ContractorWageUpdateRequest = {
          periodStart: formData.periodStart,
          periodEnd: formData.periodEnd,
          daysWorked: formData.daysWorked ? parseInt(formData.daysWorked) : undefined,
          hoursWorked: formData.hoursWorked ? parseFloat(formData.hoursWorked) : undefined,
          grossAmount: parseFloat(formData.grossAmount),
          deductions: formData.deductions ? parseFloat(formData.deductions) : 0,
          netAmount: parseFloat(formData.netAmount),
          paymentStatus: formData.paymentStatus,
          paymentDate: formData.paymentDate || undefined
        }
        await contractorWageService.updateWage(wageId!, payload)
        notify("Wage record updated successfully")
        navigate("/contractor/wages")
      }
    } catch (err: any) {
      console.error(err)
      setError(err.message || "Failed to save wage record")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div style={{ padding: '24px' }}>Loading...</div>

  return (
    <div className="fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <button 
        className="icon-button" 
        onClick={() => navigate("/contractor/wages")}
        style={{ marginBottom: '16px' }}
      >
        <Icon name="chevron" size={16} /> Back to Wages
      </button>

      <header className="page-header">
        <h1>{isNew ? "Create Wage Record" : "Edit Wage Record"}</h1>
        <p className="muted">{isNew ? "Record wages for a worker's employment period." : "Update an existing wage record and payment status."}</p>
      </header>

      {error && <div className="toast" style={{ position: 'relative', marginBottom: '24px' }}>{error}</div>}

      <div className="card">
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {isNew && (
            <div className="form-group">
              <label>Worker Employment *</label>
              <select 
                required
                value={formData.employmentId}
                onChange={e => setFormData({ ...formData, employmentId: e.target.value })}
                className="input-field"
              >
                <option value="">Select an active worker...</option>
                {employments.map(emp => (
                  <option key={emp.employmentId} value={emp.employmentId}>
                    {emp.workerName} - {emp.jobTitle} at {emp.worksiteName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label>Period Start *</label>
              <input 
                type="date"
                required
                value={formData.periodStart}
                onChange={e => setFormData({ ...formData, periodStart: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="form-group">
              <label>Period End *</label>
              <input 
                type="date"
                required
                value={formData.periodEnd}
                onChange={e => setFormData({ ...formData, periodEnd: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label>Days Worked</label>
              <input 
                type="number"
                min="0"
                value={formData.daysWorked}
                onChange={e => setFormData({ ...formData, daysWorked: e.target.value })}
                className="input-field"
                placeholder="e.g. 26"
              />
            </div>
            <div className="form-group">
              <label>Hours Worked</label>
              <input 
                type="number"
                min="0"
                step="0.5"
                value={formData.hoursWorked}
                onChange={e => setFormData({ ...formData, hoursWorked: e.target.value })}
                className="input-field"
                placeholder="e.g. 208"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label>Gross Amount (₹) *</label>
              <input 
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.grossAmount}
                onChange={e => setFormData({ ...formData, grossAmount: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="form-group">
              <label>Deductions (₹)</label>
              <input 
                type="number"
                min="0"
                step="0.01"
                value={formData.deductions}
                onChange={e => setFormData({ ...formData, deductions: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="form-group">
              <label>Net Amount (₹) *</label>
              <input 
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.netAmount}
                readOnly
                className="input-field"
                style={{ backgroundColor: 'var(--surface-sunken)' }}
              />
            </div>
          </div>

          {!isNew && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', padding: '16px', backgroundColor: 'var(--surface-sunken)', borderRadius: '8px' }}>
              <div className="form-group">
                <label>Payment Status</label>
                <select 
                  value={formData.paymentStatus}
                  onChange={e => setFormData({ ...formData, paymentStatus: e.target.value })}
                  className="input-field"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="PROCESSING">PROCESSING</option>
                  <option value="PAID">PAID</option>
                  <option value="FAILED">FAILED</option>
                </select>
              </div>
              <div className="form-group">
                <label>Payment Date</label>
                <input 
                  type="date"
                  value={formData.paymentDate}
                  onChange={e => setFormData({ ...formData, paymentDate: e.target.value })}
                  className="input-field"
                  disabled={formData.paymentStatus !== 'PAID'}
                  required={formData.paymentStatus === 'PAID'}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
            <button 
              type="button" 
              className="button button-outline" 
              onClick={() => navigate("/contractor/wages")}
              disabled={saving}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="button button-primary"
              disabled={saving}
            >
              {saving ? "Saving..." : isNew ? "Create Record" : "Update Record"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
