import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Icon, Badge } from "../../components/AppUI"
import { contractorWageService, ContractorWageResponse } from "../../data/services/contractorWageService"
import { formatCurrency, formatDate } from "../../utils/formatters"

export default function ContractorWages() {
  const navigate = useNavigate()
  const [wages, setWages] = useState<ContractorWageResponse[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadWages()
  }, [])

  const loadWages = async () => {
    try {
      const data = await contractorWageService.getWages()
      setWages(data)
    } catch (err) {
      console.error("Failed to load wages", err)
    } finally {
      setLoading(false)
    }
  }

  const getBadgeProps = (status: string) => {
    switch (status) {
      case 'PROCESSING': return { warning: true }
      case 'FAILED': return { destructive: true }
      case 'PENDING': return { neutral: true }
      case 'PAID': 
      default: return {}
    }
  }

  return (
    <div className="fade-in">
      <header className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>Wage Management</h1>
            <p className="muted">Manage wage records and payments for your workforce.</p>
          </div>
          <button className="button button-primary" onClick={() => navigate("/contractor/wages/new")}>
            <Icon name="plus" size={16} />
            <span style={{ marginLeft: '8px' }}>New wage record</span>
          </button>
        </div>
      </header>
      
      {loading ? (
        <div style={{ padding: '24px', textAlign: 'center' }}>Loading...</div>
      ) : wages.length === 0 ? (
        <div className="empty-state">
          <Icon name="wallet" size={48} />
          <h3>No wage records</h3>
          <p>You haven't added any wage records yet.</p>
        </div>
      ) : (
        <div className="card">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <th style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>Worker</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>Job & Worksite</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>Period</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', textAlign: 'right' }}>Net Amount</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>Status</th>
                  <th style={{ padding: '12px 16px', color: 'var(--text-secondary)', width: '60px' }}></th>
                </tr>
              </thead>
              <tbody>
                {wages.map(wage => (
                  <tr key={wage.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <strong>{wage.workerName}</strong>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontSize: '0.9rem' }}>{wage.jobTitle}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{wage.worksiteName}</div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.9rem' }}>
                      {formatDate(wage.periodStart)} - {formatDate(wage.periodEnd)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: '500' }}>
                      {formatCurrency(wage.netAmount)}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <Badge {...getBadgeProps(wage.paymentStatus)}>{wage.paymentStatus}</Badge>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <button 
                        className="icon-button"
                        onClick={() => navigate(`/contractor/wages/${wage.id}`)}
                        aria-label="View details"
                      >
                        <Icon name="chevron" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
