import { getFirebaseAuth } from '../config/firebase'
import type { Loan, LoanCalculation, LoanFormData } from '../types/loan'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const user = getFirebaseAuth().currentUser
  if (!user) throw new Error('Please sign in before managing loans.')
  const token = await user.getIdToken()
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...options.headers },
  })
  const result = (await response.json()) as { success: boolean; message?: string } & T
  if (!response.ok || !result.success) throw new Error(result.message ?? 'Loan request failed.')
  return result
}

export function calculateLoan(data: LoanFormData): LoanCalculation {
  const principal = Number(data.principalAmount)
  const rate = Number(data.interestRate) / 100
  const months = Number(data.durationMonths)
  const interest = data.interestType === 'FLAT'
    ? principal * rate * months
    : rate === 0 ? 0 : principal * rate * ((1 + rate) ** months) / (((1 + rate) ** months) - 1) * months - principal
  const totalInterest = roundMoney(interest)
  const totalRepayment = roundMoney(principal + totalInterest)
  return { totalInterest, totalRepayment, installmentAmount: roundMoney(totalRepayment / months), numberOfInstallments: months }
}

function roundMoney(value: number) { return Math.round((value + Number.EPSILON) * 100) / 100 }

export async function listLoans() { return request<{ loans: Loan[] }>('/api/loans') }
export async function getLoan(id: string) { return request<{ loan: Loan }>(`/api/loans/${id}`) }
export async function createLoan(data: LoanFormData) { return request<{ loan: Loan }>('/api/loans', { method: 'POST', body: JSON.stringify({ ...data, principalAmount: Number(data.principalAmount), interestRate: Number(data.interestRate), durationMonths: Number(data.durationMonths) }) }) }
