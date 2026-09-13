import { getFirebaseAuth } from '../config/firebase'
import type { Installment, Payment, PaymentMethod } from '../types/payment'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const user = getFirebaseAuth().currentUser
  if (!user) throw new Error('Please sign in before managing payments.')
  const token = await user.getIdToken()
  const response = await fetch(`${apiUrl}${path}`, { ...options, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...options.headers } })
  const result = (await response.json()) as { success: boolean; message?: string } & T
  if (!response.ok || !result.success) throw new Error(result.message ?? 'Payment request failed.')
  return result
}

export async function listInstallments(loanId: string) { return request<{ installments: Installment[] }>(`/api/payments/installments/${loanId}`) }
export async function listAllInstallments() { return request<{ installments: Installment[] }>('/api/payments/installments') }
export async function listPayments(loanId?: string) { return request<{ payments: Payment[] }>(loanId ? `/api/payments?loanId=${encodeURIComponent(loanId)}` : '/api/payments') }
export async function recordPayment(data: { loanId: string; installmentId: string; amount: number; paymentDate: string; paymentMethod: PaymentMethod; reference: string; notes: string; idempotencyKey: string }) { return request<{ payment: { paymentId: string } }>('/api/payments', { method: 'POST', body: JSON.stringify(data) }) }
