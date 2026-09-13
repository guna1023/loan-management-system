import { ArrowLeft, CircleDollarSign, Edit3, LogOut, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getCustomer, updateCustomerStatus } from '../services/customerService'
import { useAuth } from '../hooks/useAuth'
import type { Customer } from '../types/customer'

export function CustomerDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  useEffect(() => {
    if (!id) return
    getCustomer(id).then(({ customer: nextCustomer }) => setCustomer(nextCustomer)).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Unable to load customer details.')).finally(() => setLoading(false))
  }, [id])

  async function handleLogout() { await logout(); navigate('/login', { replace: true }) }

  async function handleStatusChange() {
    if (!customer) return
    const nextStatus = customer.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    const action = nextStatus === 'INACTIVE' ? 'deactivate' : 'reactivate'
    if (!window.confirm(`Are you sure you want to ${action} ${customer.fullName}?`)) return
    setUpdatingStatus(true)
    try { await updateCustomerStatus(customer.id, nextStatus); setCustomer({ ...customer, status: nextStatus }) } catch (statusError) { setError(statusError instanceof Error ? statusError.message : 'Unable to update customer status.') } finally { setUpdatingStatus(false) }
  }

  if (loading) return <div className="auth-loading">Loading customer...</div>
  if (!customer) return <main className="dashboard-shell"><section className="dashboard-content"><div className="empty-panel error-panel">{error ?? 'Customer not found.'}<Link className="secondary-button" to="/customers">Back to customers</Link></div></section></main>

  return <main className="dashboard-shell"><header className="dashboard-topbar"><Link className="brand-mark" to="/dashboard"><CircleDollarSign size={24} /> Ledgerly</Link><div className="topbar-actions"><span className="topbar-user">{profile?.displayName}</span><button className="logout-button" type="button" onClick={handleLogout}><LogOut size={16} /> Log out</button></div></header><section className="dashboard-content details-content"><Link className="back-link" to="/customers"><ArrowLeft size={16} /> Back to customers</Link><div className="details-heading"><div><p className="eyebrow">{customer.customerId}</p><h1>{customer.fullName}</h1><p className="hero-text">Customer profile and financial summary.</p></div><div className="details-actions"><span className={`status-pill ${customer.status.toLowerCase()}`}>{customer.status}</span><Link className="secondary-button" to={`/customers/${customer.id}/edit`}><Edit3 size={16} /> Edit</Link><button className="secondary-button" type="button" onClick={handleStatusChange} disabled={updatingStatus}>{updatingStatus ? 'Updating...' : customer.status === 'ACTIVE' ? 'Deactivate' : 'Reactivate'}</button></div></div><div className="details-grid"><section className="detail-card"><div className="detail-card-title"><UserRound size={18} /><h2>Personal and contact information</h2></div><Detail label="Phone" value={customer.phone} /><Detail label="Email" value={customer.email || 'Not provided'} /><Detail label="Address" value={customer.address} /><Detail label="Date of birth" value={customer.dateOfBirth || 'Not provided'} /><Detail label="Government ID" value={`${customer.governmentIdType}: ${customer.governmentIdNumber}`} /></section><section className="detail-card"><div className="detail-card-title"><ShieldCheck size={18} /><h2>Employment and emergency contact</h2></div><Detail label="Occupation" value={customer.occupation} /><Detail label="Monthly income" value={`₹${customer.monthlyIncome.toLocaleString('en-IN')}`} /><Detail label="Emergency contact" value={customer.emergencyContactName} /><Detail label="Emergency phone" value={customer.emergencyContactPhone} /><Detail label="Notes" value={customer.notes || 'No notes added'} /></section></div><section className="detail-card summary-detail-card"><div className="detail-card-title"><h2>Loan summary</h2><span className="coming-label">Loan records arrive in the next phase</span></div><div className="summary-metrics"><Metric label="Total borrowed" value={`₹${customer.totalBorrowed.toLocaleString('en-IN')}`} /><Metric label="Total paid" value={`₹${customer.totalPaid.toLocaleString('en-IN')}`} /><Metric label="Outstanding" value={`₹${customer.totalOutstanding.toLocaleString('en-IN')}`} /><Metric label="Payment history" value="Coming next" /></div></section></section></main>
}

function Detail({ label, value }: { label: string; value: string }) { return <div className="detail-row"><span>{label}</span><strong>{value}</strong></div> }
function Metric({ label, value }: { label: string; value: string }) { return <div><span>{label}</span><strong>{value}</strong></div> }
