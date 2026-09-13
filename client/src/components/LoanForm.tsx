import { ArrowLeft, Calculator, Save } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listCustomers } from '../services/customerService'
import { calculateLoan, createLoan } from '../services/loanService'
import type { Customer } from '../types/customer'
import type { LoanFormData } from '../types/loan'

const emptyForm: LoanFormData = { customerId: '', principalAmount: '', interestRate: '', interestType: 'FLAT', durationMonths: '', startDate: new Date().toISOString().slice(0, 10), firstDueDate: '', notes: '' }

export function LoanForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState<LoanFormData>(emptyForm)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loadingCustomers, setLoadingCustomers] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listCustomers().then(({ customers: nextCustomers }) => setCustomers(nextCustomers.filter((customer) => customer.status === 'ACTIVE'))).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Unable to load customers.')).finally(() => setLoadingCustomers(false))
  }, [])

  const calculation = useMemo(() => {
    const valid = Number(form.principalAmount) > 0 && Number(form.interestRate) >= 0 && Number(form.durationMonths) > 0
    return valid ? calculateLoan(form) : null
  }, [form])

  function updateField(field: keyof LoanFormData, value: string) { setForm((current) => ({ ...current, [field]: value })) }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!calculation) { setError('Enter a positive amount and duration, with a zero or higher interest rate.'); return }
    if (!form.firstDueDate || new Date(form.firstDueDate) < new Date(form.startDate)) { setError('First due date must be on or after the start date.'); return }
    setSaving(true)
    try { const result = await createLoan(form); navigate(`/loans/${result.loan.id}`) } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Unable to save loan.') } finally { setSaving(false) }
  }

  return <main className="dashboard-shell"><header className="dashboard-topbar"><Link className="brand-mark" to="/loans">Ledgerly</Link><Link className="back-link" to="/loans"><ArrowLeft size={16} /> Back to loans</Link></header><section className="form-page-content"><div className="page-heading"><p className="eyebrow">Loan records</p><h1>Create loan</h1><p className="hero-text">Choose an existing customer and review the repayment calculation before saving.</p></div>{error && <p className="form-error page-error" role="alert">{error}</p>}<form className="customer-form" onSubmit={handleSubmit}><fieldset><legend>Loan terms</legend><div className="form-grid"><label className="form-field full-span"><span>Customer *</span><select value={form.customerId} required disabled={loadingCustomers} onChange={(event) => updateField('customerId', event.target.value)}><option value="">{loadingCustomers ? 'Loading customers...' : 'Select a customer'}</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.fullName} · {customer.customerId}</option>)}</select></label><Field label="Loan amount" required type="number" min="0.01" value={form.principalAmount} onChange={(value) => updateField('principalAmount', value)} /><Field label="Interest rate (% per month)" required type="number" min="0" step="0.01" value={form.interestRate} onChange={(value) => updateField('interestRate', value)} /><label className="form-field"><span>Interest type *</span><select value={form.interestType} onChange={(event) => updateField('interestType', event.target.value)}><option value="FLAT">Flat interest</option><option value="REDUCING">Reducing balance</option></select></label><Field label="Duration (months)" required type="number" min="1" step="1" value={form.durationMonths} onChange={(value) => updateField('durationMonths', value)} /><Field label="Start date" required type="date" value={form.startDate} onChange={(value) => updateField('startDate', value)} /><Field label="First payment / due date" required type="date" value={form.firstDueDate} onChange={(value) => updateField('firstDueDate', value)} /></div><label className="form-field"><span>Notes</span><textarea value={form.notes} maxLength={1000} rows={4} onChange={(event) => updateField('notes', event.target.value)} /></label></fieldset>{calculation && <section className="calculation-panel"><div className="detail-card-title"><Calculator size={18} /><h2>Repayment preview</h2></div><div className="summary-metrics"><Metric label="Total interest" value={`₹${calculation.totalInterest.toLocaleString('en-IN')}`} /><Metric label="Total repayment" value={`₹${calculation.totalRepayment.toLocaleString('en-IN')}`} /><Metric label="Monthly installment" value={`₹${calculation.installmentAmount.toLocaleString('en-IN')}`} /><Metric label="Installments" value={String(calculation.numberOfInstallments)} /></div></section>}<div className="form-actions"><Link className="secondary-button" to="/loans">Cancel</Link><button className="primary-button" type="submit" disabled={saving || loadingCustomers}><Save size={17} /> {saving ? 'Saving...' : 'Create loan'}</button></div></form></section></main>
}

function Field({ label, value, onChange, required, type = 'text', min, step }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; type?: string; min?: string; step?: string }) { return <label className="form-field"><span>{label}{required && <em> *</em>}</span><input type={type} value={value} required={required} min={min} step={step} onChange={(event) => onChange(event.target.value)} /></label> }
function Metric({ label, value }: { label: string; value: string }) { return <div><span>{label}</span><strong>{value}</strong></div> }
