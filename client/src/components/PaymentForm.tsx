import { CreditCard, Save } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { recordPayment, listInstallments } from '../services/paymentService'
import type { Installment, PaymentMethod } from '../types/payment'

export function PaymentForm({ loanId, onSaved }: { loanId: string; onSaved: () => void }) {
  const [installments, setInstallments] = useState<Installment[]>([])
  const [installmentId, setInstallmentId] = useState('')
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10))
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { listInstallments(loanId).then(({ installments: next }) => setInstallments(next.filter((item) => item.remainingAmount > 0))).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Unable to load installments.')).finally(() => setLoading(false)) }, [loanId])
  const selected = installments.find((item) => item.id === installmentId)
  function handleInstallmentChange(value: string) { setInstallmentId(value); const item = installments.find((installment) => installment.id === value); setAmount(item ? String(item.remainingAmount) : '') }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setError(null); setMessage(null); if (!selected) { setError('Select an installment.'); return }; if (Number(amount) <= 0 || Number(amount) > selected.remainingAmount) { setError(`Enter an amount from 0.01 to ${selected.remainingAmount}.`); return }; setSaving(true); try { const result = await recordPayment({ loanId, installmentId, amount: Number(amount), paymentDate, paymentMethod, reference, notes, idempotencyKey }); setMessage(`Payment ${result.payment.paymentId} recorded successfully.`); setAmount(''); setReference(''); setNotes(''); setIdempotencyKey(crypto.randomUUID()); const refreshed = await listInstallments(loanId); setInstallments(refreshed.installments.filter((item) => item.remainingAmount > 0)); setInstallmentId(''); onSaved() } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Payment could not be recorded.') } finally { setSaving(false) } }
  return <section className="payment-form-panel"><div className="detail-card-title"><CreditCard size={18} /><h2>Record payment</h2></div>{loading ? <p className="muted-copy">Loading installments...</p> : installments.length === 0 ? <p className="muted-copy">There are no outstanding installments for this loan.</p> : <form className="payment-form" onSubmit={handleSubmit}><label className="form-field"><span>Installment *</span><select required value={installmentId} onChange={(event) => handleInstallmentChange(event.target.value)}><option value="">Select installment</option>{installments.map((item) => <option key={item.id} value={item.id}>#{item.installmentNumber} · Due {item.dueDate} · Remaining ₹{item.remainingAmount.toLocaleString('en-IN')}</option>)}</select></label><div className="form-grid"><label className="form-field"><span>Amount *</span><input required type="number" min="0.01" max={selected?.remainingAmount} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></label><label className="form-field"><span>Payment date *</span><input required type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} /></label><label className="form-field"><span>Payment method *</span><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}><option value="CASH">Cash</option><option value="BANK_TRANSFER">Bank transfer</option><option value="UPI">UPI</option><option value="OTHER">Other</option></select></label><label className="form-field"><span>Reference</span><input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Optional" /></label></div><label className="form-field"><span>Notes</span><textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="success-message" role="status">{message}</p>}<button className="primary-button" type="submit" disabled={saving}><Save size={16} /> {saving ? 'Recording...' : 'Record payment'}</button></form>}</section>
}
