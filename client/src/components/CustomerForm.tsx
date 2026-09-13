import { ArrowLeft, Save } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createCustomer, getCustomer, updateCustomer } from '../services/customerService'
import type { Customer, CustomerFormData } from '../types/customer'

const emptyForm: CustomerFormData = {
  fullName: '', phone: '', email: '', address: '', dateOfBirth: '', governmentIdType: '', governmentIdNumber: '', occupation: '', monthlyIncome: '', emergencyContactName: '', emergencyContactPhone: '', notes: '',
}

export function CustomerForm({ customerId }: { customerId?: string }) {
  const navigate = useNavigate()
  const routeParams = useParams<{ id: string }>()
  const activeCustomerId = customerId ?? routeParams.id
  const [form, setForm] = useState<CustomerFormData>(emptyForm)
  const [status, setStatus] = useState<Customer['status']>('ACTIVE')
  const [loading, setLoading] = useState(Boolean(activeCustomerId))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!activeCustomerId) return
    getCustomer(activeCustomerId).then(({ customer }) => {
      setForm(toFormData(customer))
      setStatus(customer.status)
    }).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Unable to load customer.')).finally(() => setLoading(false))
  }, [activeCustomerId])

  function updateField(field: keyof CustomerFormData, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSaving(true)
    try {
      if (activeCustomerId) {
        await updateCustomer(activeCustomerId, form, status)
        navigate(`/customers/${activeCustomerId}`)
      } else {
        const result = await createCustomer(form)
        navigate(`/customers/${result.customer.id}`)
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save customer.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="auth-loading">Loading customer...</div>

  return (
    <main className="dashboard-shell">
      <header className="dashboard-topbar"><Link className="brand-mark" to="/customers">Ledgerly</Link><Link className="back-link" to={activeCustomerId ? `/customers/${activeCustomerId}` : '/customers'}><ArrowLeft size={16} /> Back to customers</Link></header>
      <section className="form-page-content">
        <div className="page-heading"><div><p className="eyebrow">Customer records</p><h1>{activeCustomerId ? 'Edit customer' : 'Add customer'}</h1><p className="hero-text">Capture the information your team needs to manage this relationship clearly.</p></div></div>
        {error && <p className="form-error page-error" role="alert">{error}</p>}
        <form className="customer-form" onSubmit={handleSubmit}>
          <fieldset><legend>Personal information</legend><div className="form-grid"><Field label="Full name" required value={form.fullName} onChange={(value) => updateField('fullName', value)} /><Field label="Date of birth" type="date" value={form.dateOfBirth} onChange={(value) => updateField('dateOfBirth', value)} /><Field label="Phone number" required value={form.phone} onChange={(value) => updateField('phone', value)} /><Field label="Email address" type="email" value={form.email} onChange={(value) => updateField('email', value)} /><Field label="Government ID type" required value={form.governmentIdType} placeholder="Aadhaar, PAN, Passport" onChange={(value) => updateField('governmentIdType', value)} /><Field label="Government ID number" required value={form.governmentIdNumber} onChange={(value) => updateField('governmentIdNumber', value)} /></div><Field label="Address" required value={form.address} onChange={(value) => updateField('address', value)} /></fieldset>
          <fieldset><legend>Employment and emergency contact</legend><div className="form-grid"><Field label="Occupation" required value={form.occupation} onChange={(value) => updateField('occupation', value)} /><Field label="Monthly income" required type="number" min="1" value={form.monthlyIncome} onChange={(value) => updateField('monthlyIncome', value)} /><Field label="Emergency contact name" required value={form.emergencyContactName} onChange={(value) => updateField('emergencyContactName', value)} /><Field label="Emergency contact phone" required value={form.emergencyContactPhone} onChange={(value) => updateField('emergencyContactPhone', value)} /></div><label className="form-field"><span>Notes</span><textarea value={form.notes} maxLength={1000} onChange={(event) => updateField('notes', event.target.value)} rows={4} /></label></fieldset>
          {activeCustomerId && <fieldset><legend>Record status</legend><label className="form-field"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value as Customer['status'])}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label></fieldset>}
          <div className="form-actions"><Link className="secondary-button" to={activeCustomerId ? `/customers/${activeCustomerId}` : '/customers'}>Cancel</Link><button className="primary-button" type="submit" disabled={saving}><Save size={17} /> {saving ? 'Saving...' : 'Save customer'}</button></div>
        </form>
      </section>
    </main>
  )
}

function Field({ label, value, onChange, required, type = 'text', placeholder, min }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; type?: string; placeholder?: string; min?: string }) {
  return <label className="form-field"><span>{label}{required && <em> *</em>}</span><input type={type} value={value} placeholder={placeholder} required={required} min={min} onChange={(event) => onChange(event.target.value)} /></label>
}

function toFormData(customer: Customer): CustomerFormData {
  return { fullName: customer.fullName, phone: customer.phone, email: customer.email, address: customer.address, dateOfBirth: customer.dateOfBirth, governmentIdType: customer.governmentIdType, governmentIdNumber: customer.governmentIdNumber, occupation: customer.occupation, monthlyIncome: String(customer.monthlyIncome), emergencyContactName: customer.emergencyContactName, emergencyContactPhone: customer.emergencyContactPhone, notes: customer.notes }
}
