import { ArrowRight, CircleDollarSign, LogOut, Plus, Search, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { listCustomers } from '../services/customerService'
import type { Customer } from '../types/customer'

export function CustomersPage() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listCustomers().then(({ customers: nextCustomers }) => setCustomers(nextCustomers)).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Unable to load customers.')).finally(() => setLoading(false))
  }, [])

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return customers
    return customers.filter((customer) => [customer.fullName, customer.phone, customer.customerId].some((value) => value.toLowerCase().includes(query)))
  }, [customers, search])

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return <main className="dashboard-shell"><header className="dashboard-topbar"><Link className="brand-mark" to="/dashboard"><CircleDollarSign size={24} /> Ledgerly</Link><nav className="app-nav"><Link className="active" to="/customers"><Users size={16} /> Customers</Link></nav><div className="topbar-actions"><span className="topbar-user">{profile?.displayName}</span><button className="logout-button" type="button" onClick={handleLogout}><LogOut size={16} /> Log out</button></div></header><section className="dashboard-content customers-content"><div className="page-heading page-heading-row"><div><p className="eyebrow">Customer records</p><h1>Customers</h1><p className="hero-text">Keep every customer relationship clear, current, and easy to find.</p></div><Link className="primary-button" to="/customers/new"><Plus size={17} /> Add customer</Link></div><div className="list-toolbar"><div className="search-box"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone, or customer ID" aria-label="Search customers" /></div><span className="result-count">{filteredCustomers.length} customer{filteredCustomers.length === 1 ? '' : 's'}</span></div>{loading && <div className="empty-panel">Loading customers...</div>}{error && <div className="empty-panel error-panel" role="alert">{error}</div>}{!loading && !error && filteredCustomers.length === 0 && <div className="empty-panel"><span className="empty-icon"><Users size={22} /></span><h2>{customers.length === 0 ? 'No customers found.' : 'No matching customers.'}</h2><p>{customers.length === 0 ? 'Add your first customer to start building the directory.' : 'Try a different name, phone number, or customer ID.'}</p>{customers.length === 0 && <Link className="primary-button" to="/customers/new"><Plus size={17} /> Add customer</Link>}</div>}{!loading && !error && filteredCustomers.length > 0 && <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>Customer</th><th>Phone</th><th>Customer ID</th><th>Active loans</th><th>Outstanding</th><th>Status</th><th /></tr></thead><tbody>{filteredCustomers.map((customer) => <tr key={customer.id}><td><Link className="customer-name" to={`/customers/${customer.id}`}>{customer.fullName}</Link><span className="customer-email">{customer.email || 'No email added'}</span></td><td>{customer.phone}</td><td className="customer-id">{customer.customerId}</td><td>{customer.activeLoans}</td><td>₹{customer.totalOutstanding.toLocaleString('en-IN')}</td><td><span className={`status-pill ${customer.status.toLowerCase()}`}>{customer.status}</span></td><td><Link className="table-action" to={`/customers/${customer.id}`}>View <ArrowRight size={14} /></Link></td></tr>)}</tbody></table></div>}</section></main>
}
