import { CircleDollarSign, LogOut, ShieldCheck, Users, WalletCards } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { listCustomers } from '../services/customerService'
import { listLoans } from '../services/loanService'
import { listAllInstallments, listPayments } from '../services/paymentService'

export function DashboardPage() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [customerCount, setCustomerCount] = useState<number | null>(null)
  const [loanStats, setLoanStats] = useState({ total: 0, active: 0, lent: 0, outstanding: 0, collected: 0, overdue: 0, today: 0 })

  useEffect(() => {
    listCustomers().then(({ customers }) => setCustomerCount(customers.length)).catch(() => setCustomerCount(null))
    Promise.all([listLoans(), listPayments(), listAllInstallments()]).then(([loanResult, paymentResult, installmentResult]) => { const today = new Date().toISOString().slice(0, 10); setLoanStats({ total: loanResult.loans.length, active: loanResult.loans.filter((loan) => loan.status === 'ACTIVE').length, lent: loanResult.loans.reduce((sum, loan) => sum + loan.principalAmount, 0), outstanding: loanResult.loans.reduce((sum, loan) => sum + loan.outstandingAmount, 0), collected: paymentResult.payments.reduce((sum, payment) => sum + payment.amount, 0), overdue: installmentResult.installments.filter((item) => item.status === 'OVERDUE').length, today: paymentResult.payments.filter((payment) => payment.paymentDate === today).reduce((sum, payment) => sum + payment.amount, 0) }) }).catch(() => undefined)
  }, [])

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-topbar">
        <Link className="brand-mark" to="/dashboard"><CircleDollarSign size={24} /> Ledgerly</Link>
        <nav className="app-nav"><Link className="active" to="/customers"><Users size={16} /> Customers</Link></nav>
        <button className="logout-button" type="button" onClick={handleLogout}><LogOut size={16} /> Log out</button>
      </header>
      <section className="dashboard-content">
        <div className="dashboard-heading"><div><p className="eyebrow">Operations overview</p><h1>Good to see you, {profile?.displayName}.</h1><p className="hero-text">Your secure workspace is ready. Loan and customer tools will appear here in the next phases.</p></div><span className="role-badge"><ShieldCheck size={15} /> {profile?.role}</span></div>
        <div className="dashboard-grid">
          <Link className="dashboard-card" to="/customers"><span className="dashboard-card-icon green"><Users size={20} /></span><span>Customers</span><strong>{customerCount === null ? 'Loading...' : customerCount}</strong><p>Manage your customer directory.</p></Link>
          <Link className="dashboard-card" to="/loans"><span className="dashboard-card-icon rust"><WalletCards size={20} /></span><span>Loans</span><strong>{loanStats.total} total · {loanStats.active} active</strong><p>₹{loanStats.lent.toLocaleString('en-IN')} lent · ₹{loanStats.outstanding.toLocaleString('en-IN')} outstanding.</p></Link>
          <article className="dashboard-card"><span className="dashboard-card-icon blue"><ShieldCheck size={20} /></span><span>Access</span><strong>Protected</strong><p>Your account is authenticated through Firebase.</p></article>
        </div>
        <div className="dashboard-grid payment-summary-grid"><article className="dashboard-card"><span>Collected</span><strong>₹{loanStats.collected.toLocaleString('en-IN')}</strong><p>Recorded payments</p></article><article className="dashboard-card"><span>Overdue installments</span><strong>{loanStats.overdue}</strong><p>Based on today's date</p></article><article className="dashboard-card"><span>Today's collections</span><strong>₹{loanStats.today.toLocaleString('en-IN')}</strong><p>Payments recorded today</p></article></div>
      </section>
    </main>
  )
}
